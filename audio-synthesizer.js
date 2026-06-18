// Procedural Web Audio API Synthesizer Engine
// Procedural Web Audio API Synthesizer and Streaming Audio Engine
class AudioSynthesizer {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;

    // Playback state
    this.isPlaying = false;
    this.currentTrack = null;
    this.elapsedTime = 0; // in seconds
    this.lastTimeUpdated = 0;

    // Sequencer state
    // HTML5 Audio Streaming
    this.audio = new Audio();
    this.audio.crossOrigin = "anonymous";
    this.audioSource = null;

    // Sequencer state (Procedural Synth Fallback)
    this.schedulerTimer = null;
    this.progressTimer = null;
    this.nextNoteTime = 0.0;
    this.step = 0;
    this.tempo = 120;
    this.scheduleAheadTime = 0.1; // 100ms lookahead
    this.schedulerInterval = 25.0; // run every 25ms
    this.scheduleAheadTime = 0.1;
    this.schedulerInterval = 25.0;

    // Sound FX nodes
    this.delayNode = null;
    // MIDI Note mapping helpers
    this.CHORD_MAP = {
      "Am": [45, 57, 60, 64], // A2, A3, C4, E4
      "F": [41, 53, 57, 60],  // F2, F3, A3, C4
      "G": [43, 55, 59, 62],  // G2, G3, B3, D4
      "Em": [40, 52, 55, 59], // E2, E3, G3, B3
      "Dm": [38, 50, 53, 57], // D2, D3, F3, A3
      "C": [36, 48, 52, 55],  // C2, C3, E3, G3
      "E7": [40, 52, 56, 59, 62], // E2, E3, G#3, B3, D4
      "Cmaj7": [48, 60, 64, 67, 71], // C3, C4, E4, G4, B4
      "Am7": [45, 57, 60, 64, 67], // A2, A3, C4, E4, G4
      "Fmaj7": [41, 53, 57, 60, 64], // F2, F3, A3, C4, E4
      "G7": [43, 55, 59, 62, 65],  // G2, G3, B3, D4, F4
      "Dm7": [50, 53, 57, 60],     // D3, F3, A3, C4
      "Em7": [40, 52, 55, 59, 62],  // E2, E3, G3, B3, D4
      "C/E": [40, 52, 55, 60, 64],  // E2, E3, G3, C4, E4
      "Gsus4": [43, 55, 58, 62],    // G2, G3, C4, D4
      "Esus4": [40, 52, 57, 59],    // E2, E3, A3, B3
      "E": [40, 52, 56, 59],        // E2, E3, G#3, B3
      "Fm": [41, 53, 56, 60],       // F2, F3, Ab3, C4
      "Db": [37, 49, 53, 56],       // Db2, Db3, F3, Ab3
      "Bbm": [46, 58, 61, 65],      // Bb2, Bb3, Db4, F4
      "C7": [48, 60, 64, 67, 70],   // C3, C4, E4, G4, Bb4
      "Eb": [39, 51, 55, 58],       // Eb2, Eb3, G3, Bb3
      "Ebm": [39, 51, 54, 58],      // Eb2, Eb3, Gb3, Bb3
      "B": [35, 47, 51, 54],        // B1, B2, D#3, F#3
      "Abm": [44, 56, 59, 63],      // Ab2, Ab3, B3, Eb4
      "Bb": [46, 58, 62, 65]        // Bb2, Bb3, D4, F4
      "Am": [45, 57, 60, 64],
      "F": [41, 53, 57, 60],
      "G": [43, 55, 59, 62],
      "Em": [40, 52, 55, 59],
      "Dm": [38, 50, 53, 57],
      "C": [36, 48, 52, 55]
    };
  }
  // Lazy initialize AudioContext on user interaction
  // Initialize AudioContext
  init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();

    // Master Gain (controls volume)
    // Master Gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);

    // Audio Analyser
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;

    // Connect master chain
    this.analyser.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Route HTML5 Audio element through Analyser
    try {
      this.audioSource = this.ctx.createMediaElementSource(this.audio);
      this.audioSource.connect(this.analyser);
    } catch (e) {
      console.warn("MediaElementSource connection error (likely re-init):", e);
    }

    // Setup Global Effects: Reverb/Delay line
    this.setupEffects();

    // Setup Native Audio events
    this.setupAudioEvents();
  }
  setupAudioEvents() {
    this.audio.ontimeupdate = () => {
      if (this.isPlaying && this.currentTrack && this.currentTrack.url) {
        this.elapsedTime = this.audio.currentTime;
        if (this.onProgressUpdate) {
          this.onProgressUpdate(this.elapsedTime);
        }
      }
    };
    this.audio.onended = () => {
      if (this.isPlaying && this.currentTrack && this.currentTrack.url) {
        this.stop();
        if (this.onTrackEnded) {
          this.onTrackEnded();
        }
      }
    };
  }
  setupEffects() {
    // Feedback Delay
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayFeedback = this.ctx.createGain();

    this.delayNode.delayTime.value = 0.35; // 350ms delay
    this.delayFeedback.gain.value = 0.3;  // moderate echoes
    this.delayNode.delayTime.value = 0.35;
    this.delayFeedback.gain.value = 0.3;

    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode); // feedback loop
    this.delayNode.connect(this.analyser);     // send delay to visualizer
    this.delayFeedback.connect(this.delayNode);
    this.delayNode.connect(this.analyser);

    // Setup continuous Vinyl Crackle generator (will play for Lo-Fi)
    // Setup continuous Vinyl Crackle
    this.setupVinylNoise();
  }
  setupVinylNoise() {
    const bufferSize = this.ctx.sampleRate * 2; // 2 seconds of noise
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      let white = Math.random() * 2 - 1;
      // Filter white noise to make it crackle and hum (brown/pink filter style)
      output[i] = white * 0.05;

      // Randomly add clicks & crackles
      if (Math.random() < 0.0001) {
        output[i] += (Math.random() > 0.5 ? 1 : -1) * 0.5;
      }
    }

    this.vinylNoiseNode = this.ctx.createBufferSource();
    this.vinylNoiseNode.buffer = noiseBuffer;
    this.vinylNoiseNode.loop = true;

    this.vinylGain = this.ctx.createGain();
    this.vinylGain.gain.value = 0.0; // start muted
    this.vinylGain.gain.value = 0.0;

    // Connect vinyl noise directly to master gain to bypass master visualizer peaks,
    // or to analyser if we want it to ripple the visualizer a bit. Let's send to analyser.
    this.vinylNoiseNode.connect(this.vinylGain);
    this.vinylGain.connect(this.analyser);
    this.vinylNoiseNode.start(0);
  }
  midiToFreq(note) {
    if (!note) return 0;
    return 440 * Math.pow(2, (note - 69) / 12);
  }
  setVolume(volume) {
    this.init();
    // volume is 0.0 to 1.0
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(volume, this.ctx.currentTime);
    }
    this.currentTrack = track;
    this.isPlaying = true;
    this.elapsedTime = startFrom;
    this.lastTimeUpdated = this.ctx.currentTime;

    this.tempo = track.tempo || 120;
    this.step = Math.floor((startFrom * (this.tempo / 60) * 4) % 16); // resume matching current step
    this.nextNoteTime = this.ctx.currentTime;

    // Enable genre-specific effects (like vinyl crackle for lo-fi)
    if (track.synthType && track.synthType.includes("lofi")) {
      this.vinylGain.gain.setTargetAtTime(0.2, this.ctx.currentTime, 0.5);
    if (track.url) {
      // --- Play streaming MP3 audio ---
      this.audio.src = track.url;
      this.audio.currentTime = startFrom;

      const playPromise = this.audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.error("Audio playback failed:", error);
          this.isPlaying = false;
        });
      }
    } else {
      this.vinylGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.5);
    }

    // Adjust delay times based on tempo
    const beatDuration = 60 / this.tempo;
    this.delayNode.delayTime.setValueAtTime(beatDuration * 0.75, this.ctx.currentTime); // dotted eighth delay

    // Start timers
    this.schedulerTimer = setInterval(() => this.scheduler(), this.schedulerInterval);

    this.progressTimer = setInterval(() => {
      if (this.isPlaying) {
        const delta = this.ctx.currentTime - this.lastTimeUpdated;
        this.lastTimeUpdated = this.ctx.currentTime;
        this.elapsedTime += delta;

        if (this.onProgressUpdate) {
          this.onProgressUpdate(this.elapsedTime);
        }

        if (this.elapsedTime >= this.currentTrack.duration) {
          this.stop();
          if (this.onTrackEnded) {
            this.onTrackEnded();
      // --- Play synthesized track ---
      this.lastTimeUpdated = this.ctx.currentTime;
      this.tempo = track.tempo || 120;
      this.step = Math.floor((startFrom * (this.tempo / 60) * 4) % 16);
      this.nextNoteTime = this.ctx.currentTime;

      if (track.synthType && track.synthType.includes("lofi")) {
        this.vinylGain.gain.setTargetAtTime(0.2, this.ctx.currentTime, 0.5);
      } else {
        this.vinylGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.5);
      }

      const beatDuration = 60 / this.tempo;
      this.delayNode.delayTime.setValueAtTime(beatDuration * 0.75, this.ctx.currentTime);

      this.schedulerTimer = setInterval(() => this.scheduler(), this.schedulerInterval);

      this.progressTimer = setInterval(() => {
        if (this.isPlaying) {
          const delta = this.ctx.currentTime - this.lastTimeUpdated;
          this.lastTimeUpdated = this.ctx.currentTime;
          this.elapsedTime += delta;

          if (this.onProgressUpdate) {
            this.onProgressUpdate(this.elapsedTime);
          }

          if (this.elapsedTime >= this.currentTrack.duration) {
            this.stop();
            if (this.onTrackEnded) {
              this.onTrackEnded();
            }
          }
        }
      }
    }, 250);
      }, 250);
    }
  }
  pause() {
    this.isPlaying = false;
    if (this.ctx) {
      // fade out vinyl
      this.vinylGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.2);
    if (this.currentTrack && this.currentTrack.url) {
      this.audio.pause();
    } else {
      if (this.ctx) {
        this.vinylGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.2);
      }
      clearInterval(this.schedulerTimer);
      clearInterval(this.progressTimer);
    }
    clearInterval(this.schedulerTimer);
  }
  resume() {
    if (!this.currentTrack) return;
    this.isPlaying = true;
    this.lastTimeUpdated = this.ctx.currentTime;
    this.nextNoteTime = this.ctx.currentTime;

    // Restore vinyl noise if lo-fi
    if (this.currentTrack.synthType && this.currentTrack.synthType.includes("lofi")) {
      this.vinylGain.gain.setTargetAtTime(0.2, this.ctx.currentTime, 0.5);
    if (this.currentTrack.url) {
      this.audio.play().catch(e => console.error("Audio resume error:", e));
    } else {
      this.lastTimeUpdated = this.ctx.currentTime;
      this.nextNoteTime = this.ctx.currentTime;

      if (this.currentTrack.synthType && this.currentTrack.synthType.includes("lofi")) {
        this.vinylGain.gain.setTargetAtTime(0.2, this.ctx.currentTime, 0.5);
      }

      this.schedulerTimer = setInterval(() => this.scheduler(), this.schedulerInterval);

      this.progressTimer = setInterval(() => {
        if (this.isPlaying) {
          const delta = this.ctx.currentTime - this.lastTimeUpdated;
          this.lastTimeUpdated = this.ctx.currentTime;
          this.elapsedTime += delta;

          if (this.onProgressUpdate) {
            this.onProgressUpdate(this.elapsedTime);
          }

          if (this.elapsedTime >= this.currentTrack.duration) {
            this.stop();
            if (this.onTrackEnded) {
              this.onTrackEnded();
            }
          }
        }
      }, 250);
    }

    this.schedulerTimer = setInterval(() => this.scheduler(), this.schedulerInterval);
  }
  stop() {
    this.isPlaying = false;

    if (this.audio) {
      this.audio.pause();
      this.audio.src = ""; // stop downloading stream
    }

    clearInterval(this.schedulerTimer);
    clearInterval(this.progressTimer);

    if (this.vinylGain) {
    if (this.vinylGain && this.ctx) {
      this.vinylGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
    }

    this.step = 0;
    this.elapsedTime = 0;
  }
  seek(seconds) {
    if (!this.currentTrack) return;
    const wasPlaying = this.isPlaying;
    this.pause();
    this.elapsedTime = Math.max(0, Math.min(seconds, this.currentTrack.duration));
    if (wasPlaying) {
      this.playTrack(this.currentTrack, this.elapsedTime);

    if (this.currentTrack.url) {
      this.audio.currentTime = this.elapsedTime;
    } else {
      if (this.onProgressUpdate) {
        this.onProgressUpdate(this.elapsedTime);
      const wasPlaying = this.isPlaying;
      this.pause();
      if (wasPlaying) {
        this.playTrack(this.currentTrack, this.elapsedTime);
      } else {
        if (this.onProgressUpdate) {
          this.onProgressUpdate(this.elapsedTime);
        }
      }
    }
  }
  // The Sequencer Loop
  // --- PROCEDURAL SYNTH SEQUENCER (Fallback) ---
  scheduler() {
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this.scheduleNote(this.step, this.nextNoteTime);
      this.advanceNote();
    }
  }
  advanceNote() {
    const secondsPerBeat = 60.0 / this.tempo;
    const stepDuration = 0.25 * secondsPerBeat; // 16th notes
    const stepDuration = 0.25 * secondsPerBeat;
    this.nextNoteTime += stepDuration;

    this.step = (this.step + 1) % 16; // 16 steps total
    this.step = (this.step + 1) % 16;
  }
  // Schedule a note for playback at a specific time
  scheduleNote(step, time) {
    const track = this.currentTrack;
    if (!track) return;
    if (!track || !track.sequence) return;

    const type = track.synthType;
    const chords = track.sequence.chords;
    const melody = track.sequence.melody;

    // Choose chord block (loops every 8 bars / 128 steps)
    const chordBlockIndex = Math.floor(step / 8) % chords.length;
    const chordName = chords[chordBlockIndex][Math.floor(step / 2) % chords[chordBlockIndex].length];
    const notesInChord = this.CHORD_MAP[chordName] || [60];

    // Get melody note
    const melodyBlockIndex = Math.floor(step / 8) % melody.length;
    const melodyNote = melody[melodyBlockIndex][step % melody[melodyBlockIndex].length];
    if (type.includes("synthwave")) {
      this.synthwaveSequencer(step, time, notesInChord, melodyNote);
    } else if (type.includes("lofi")) {
      this.lofiSequencer(step, time, notesInChord, melodyNote);
    } else if (type.includes("ambient")) {
      this.ambientSequencer(step, time, notesInChord, melodyNote);
    } else if (type.includes("cyberpunk")) {
      this.cyberpunkSequencer(step, time, notesInChord, melodyNote);
    }
    // Simple default visual synth generator
    if (step % 4 === 0) this.playKick(time, 120, 0.4);
    if (step % 8 === 4) this.playSnare(time, 0.2);
    if (step % 2 === 0) this.playBassPluck(time, notesInChord[0] - 12, 0.3);
    if (step % 8 === 0) this.playPad(time, notesInChord, 0.2, 1.8);
    if (melodyNote) this.playLead(time, melodyNote, 0.15, "triangle", 0.2);
  }
  // SYNTHWAVE SEQUENCER
  synthwaveSequencer(step, time, chordNotes, melodyNote) {
    // 1. Kick Drum: steps 0, 4, 8, 12
    if (step % 4 === 0) {
      this.playKick(time, 150, 0.4);
    }

    // 2. Snare Drum: steps 4, 12
    if (step % 8 === 4) {
      this.playSnare(time, 0.25);
    }

    // 3. Arpeggiated Bass (8th notes, so on steps 0, 2, 4, 6, 8, 10, 12, 14)
    if (step % 2 === 0) {
      // alternate octaves of chord root
      const rootNote = chordNotes[0]; // root of chord (low)
      const octaveOffset = (step % 4 === 0) ? 0 : 12; // jump 1 octave
      this.playBassPluck(time, rootNote + octaveOffset - 12, 0.35, "sawtooth", 0.15);
    }

    // 4. Pad chords: slow swelling chord pad on step 0 and 8
    if (step % 8 === 0) {
      this.playPad(time, chordNotes, 0.25, 1.8);
    }

    // 5. Retro Lead Synth: play melody notes
    if (melodyNote) {
      this.playLead(time, melodyNote, 0.18, "sawtooth", 0.3);
    }
  }
  // LO-FI SEQUENCER
  lofiSequencer(step, time, chordNotes, melodyNote) {
    // 1. Cozy Kick: steps 0, 10
    if (step === 0 || step === 10) {
      this.playKick(time, 90, 0.35, 0.25);
    }

    // 2. Rim Snare: steps 4, 12 (very soft)
    if (step === 4 || step === 12) {
      this.playSoftSnare(time, 0.15);
    }

    // 3. Hi-Hat: steps 2, 6, 10, 14
    if (step % 4 === 2) {
      this.playHiHat(time, 0.05);
    }

    // 4. Rhodes Chord: beautiful jazz chords played on step 0
    if (step % 8 === 0) {
      this.playRhodes(time, chordNotes, 0.3, 2.2);
    }

    // 5. Soft Sub-Bass
    if (step % 4 === 0) {
      const rootNote = chordNotes[0];
      this.playBassPluck(time, rootNote - 12, 0.4, "sine", 0.4);
    }

    // 6. Whimsical Lofi Lead
    if (melodyNote && Math.random() > 0.2) { // add some human feel by skipping notes
      this.playLead(time, melodyNote, 0.1, "triangle", 0.3);
    }
  }
  // AMBIENT SEQUENCER
  ambientSequencer(step, time, chordNotes, melodyNote) {
    // Ambient has no drums or fast bass loops!
    // 1. Slow, long swelling pads on step 0
    if (step === 0) {
      // Play a lush atmospheric cluster chord
      this.playAmbientPad(time, chordNotes, 0.35, 4.0);
    }

    // 2. Sparse random bell-like melody notes
    if (melodyNote && step % 4 === 2 && Math.random() > 0.3) {
      this.playPluckyBell(time, melodyNote + 12, 0.2, 0.8);
    }
  }
  // CYBERPUNK SEQUENCER
  cyberpunkSequencer(step, time, chordNotes, melodyNote) {
    // 1. Heavy industrial kick: steps 0, 4, 8, 12
    if (step % 4 === 0) {
      this.playKick(time, 200, 0.6, 0.2);
    }

    // 2. Harsh Snare: steps 4, 12
    if (step % 8 === 4) {
      this.playSnare(time, 0.35, "highpass", 1000);
    }

    // 3. Hyper Bass (16th notes, aggressive overdrive)
    const rootNote = chordNotes[0];
    const bassNote = step % 4 === 3 ? rootNote + 7 : rootNote; // add a minor fifth bounce
    this.playCyberpunkBass(time, bassNote - 12, 0.45, 0.08);

    // 4. Industrial Pad: step 0 and 8
    if (step % 8 === 0) {
      this.playPad(time, chordNotes, 0.22, 1.2, "sawtooth");
    }

    // 5. Acid Synth Lead
    if (melodyNote) {
      this.playLead(time, melodyNote, 0.3, "sawtooth", 0.12, true); // distort/slide
    }
  }
  // ================= AUDIO GENERATION INSTRUMENTS =================
  // 1. KICK DRUM
  playKick(time, startFreq, volume, duration = 0.15) {
  // Synthesizer voice generators
  playKick(time, startFreq, volume) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.analyser);

    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(0.01, time + duration); // pitch sweep down

    osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.12);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration); // volume fade out

    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    osc.start(time);
    osc.stop(time + duration);
    osc.stop(time + 0.12);
  }
  // 2. SNARE DRUM (Filtered Noise)
  playSnare(time, volume, filterType = "bandpass", filterFreq = 1200) {
    const bufferSize = this.ctx.sampleRate * 0.2; // 200ms
  playSnare(time, volume) {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.15;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = filterType;
    noiseFilter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();

    noise.connect(noiseFilter);
    noiseFilter.connect(gain);
    gain.connect(this.analyser);

    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    noise.start(time);
    noise.stop(time + 0.2);
  }
  // Soft/Jazz snare for lofi
  playSoftSnare(time, volume) {
    this.playSnare(time, volume, "bandpass", 800);
  }
  // 3. HI-HAT (Short high-pass noise)
  playHiHat(time, volume) {
    const bufferSize = this.ctx.sampleRate * 0.05; // 50ms
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 7000;

    filter.type = "bandpass";
    filter.frequency.value = 1000;
    const gain = this.ctx.createGain();

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.analyser);

    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
    noise.start(time);
    noise.stop(time + 0.05);
    noise.stop(time + 0.15);
  }
  // 4. BASS PLUCK
  playBassPluck(time, note, volume, oscType = "sawtooth", duration = 0.2) {
  playBassPluck(time, note, volume) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = oscType;
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(this.midiToFreq(note), time);

    // Lowpass filter sweep for warm bass
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(800, time);
    filter.frequency.exponentialRampToValueAtTime(120, time + duration);

    filter.frequency.setValueAtTime(600, time);
    filter.frequency.exponentialRampToValueAtTime(100, time + 0.2);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.analyser);

    osc.start(time);
    osc.stop(time + duration);
    osc.stop(time + 0.2);
  }
  // 5. CYBERPUNK BASS (Aggressive distorted)
  playCyberpunkBass(time, note, volume, duration = 0.12) {
    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    // Wave shaper for distortion
    const distortion = this.ctx.createWaveShaper();
    distortion.curve = this.makeDistortionCurve(50);
    distortion.oversample = "4x";

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(this.midiToFreq(note), time);

    // Sub-oscillator for raw rumble
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(this.midiToFreq(note - 12), time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1500, time);
    filter.frequency.exponentialRampToValueAtTime(250, time + duration);

    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(distortion);
    distortion.connect(filter);
    subOsc.connect(filter);

    filter.connect(gain);
    gain.connect(this.analyser);

    osc.start(time);
    subOsc.start(time);
    osc.stop(time + duration);
    subOsc.stop(time + duration);
  }
  makeDistortionCurve(amount) {
    const k = typeof amount === "number" ? amount : 50;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }
  // 6. CHORD PAD (Lush synthwave chords)
  playPad(time, notes, volume, duration = 1.5, type = "sawtooth") {
  playPad(time, notes, volume, duration) {
    if (!this.ctx) return;
    const voices = [];
    const padGain = this.ctx.createGain();

    padGain.gain.setValueAtTime(0, time);
    padGain.gain.linearRampToValueAtTime(volume, time + 0.3); // smooth attack
    padGain.gain.linearRampToValueAtTime(volume, time + 0.3);
    padGain.gain.setValueAtTime(volume, time + duration - 0.4);
    padGain.gain.exponentialRampToValueAtTime(0.001, time + duration); // smooth release
    padGain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(700, time);
    filter.frequency.exponentialRampToValueAtTime(500, time + duration);

    notes.forEach((note, index) => {
      // 2 detuned oscillators per note for chorus effect
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();

      osc1.type = type;
      osc1.frequency.setValueAtTime(this.midiToFreq(note), time);
      osc1.detune.value = -8;

      osc2.type = type;
      osc2.frequency.setValueAtTime(this.midiToFreq(note), time);
      osc2.detune.value = 8;

      osc1.connect(filter);
      osc2.connect(filter);

      voices.push(osc1, osc2);
    });

    filter.connect(padGain);
    padGain.connect(this.delayNode); // route through delay
    padGain.connect(this.analyser);

    voices.forEach(v => {
      v.start(time);
      v.stop(time + duration);
    });
  }
  // 7. LO-FI RHODES (Electric Piano)
  playRhodes(time, notes, volume, duration = 2.0) {
    const voices = [];
    const rhodesGain = this.ctx.createGain();

    rhodesGain.gain.setValueAtTime(0, time);
    rhodesGain.gain.linearRampToValueAtTime(volume, time + 0.1);
    rhodesGain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    // Add tremolo LFO (frequency modulation)
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 4.5; // 4.5Hz tremolo
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.05;

    notes.forEach(note => {
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(this.midiToFreq(note), time);

      // Hook up LFO to oscillator detune/frequency for chorusing vibe
      lfoGain.connect(osc.frequency);
      osc.connect(rhodesGain);
      osc.connect(padGain);
      voices.push(osc);
    });

    lfo.connect(lfoGain);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1000;

    rhodesGain.connect(filter);
    filter.connect(this.delayNode);
    filter.connect(this.analyser);

    lfo.start(time);
    voices.forEach(v => v.start(time));

    lfo.stop(time + duration);
    voices.forEach(v => v.stop(time + duration));
  }
  // 8. AMBIENT PAD (Slow atmospheric sweep)
  playAmbientPad(time, notes, volume, duration = 4.0) {
    const voices = [];
    const padGain = this.ctx.createGain();

    padGain.gain.setValueAtTime(0, time);
    padGain.gain.linearRampToValueAtTime(volume, time + 1.2); // very slow attack
    padGain.gain.setValueAtTime(volume, time + duration - 1.5);
    padGain.gain.exponentialRampToValueAtTime(0.001, time + duration); // long tail release

    // Filter sweeps up and down
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 4.0; // resonant peaks
    filter.frequency.setValueAtTime(300, time);
    filter.frequency.linearRampToValueAtTime(800, time + 2.0);
    filter.frequency.linearRampToValueAtTime(400, time + duration);

    notes.forEach(note => {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(this.midiToFreq(note - 12), time); // lower octave
      osc1.detune.value = -12;

      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(this.midiToFreq(note), time);
      osc2.detune.value = 12;

      osc1.connect(filter);
      osc2.connect(filter);

      voices.push(osc1, osc2);
    });

    filter.connect(padGain);
    padGain.connect(this.delayNode);
    padGain.connect(this.analyser);

    voices.forEach(v => {
      v.start(time);
      v.stop(time + duration);
    });
  }
  // 9. LEADS & MELODIES
  playLead(time, note, volume, type = "sawtooth", duration = 0.2, acidMode = false) {
  playLead(time, note, volume, type, duration) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(this.midiToFreq(note), time);

    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    filter.type = "lowpass";
    if (acidMode) {
      // High resonance and fast envelope sweep for acid cyberpunk sound
      filter.Q.value = 8.0;
      filter.frequency.setValueAtTime(2500, time);
      filter.frequency.exponentialRampToValueAtTime(200, time + duration);

      // Pitch slide (glissando) simulation
      osc.frequency.exponentialRampToValueAtTime(this.midiToFreq(note - 5), time + duration);
    } else {
      filter.Q.value = 2.0;
      filter.frequency.setValueAtTime(1500, time);
      filter.frequency.exponentialRampToValueAtTime(600, time + duration);
    }

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.delayNode); // feed leads into delay echo line
    osc.connect(gain);
    gain.connect(this.analyser);

    osc.start(time);
    osc.stop(time + duration);
  }
  // 10. PLUCKY AMBIENT BELLS
  playPluckyBell(time, note, volume, duration = 1.0) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(this.midiToFreq(note), time);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(this.midiToFreq(note + 7), time); // fifth interval chime
    osc2.detune.value = 15; // chime ring

    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.delayNode);
    gain.connect(this.analyser);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration);
    osc2.stop(time + duration);
  }
}
// Global player singleton instance
// Global player instance
const player = new AudioSynthesizer();
