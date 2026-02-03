const visualizerContainer = document.getElementById('visualizer-container');
const algoSelect = document.getElementById('algo-select');
const speedSlider = document.getElementById('speed-slider');
const generateBtn = document.getElementById('generate-btn');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const voiceSelect = document.getElementById('voice-select');
const infoPanel = document.getElementById('step-description');
const algoInfo = document.getElementById('algo-info');
const codeDisplay = document.getElementById('code-display');

// Use a smaller number of bars for better visibility of operations
let arraySize = 20;
let array = [];
let delay = 500;
let isSorting = false;
let currentAbortController = null;

// Algorithm Pseudocode/Code Definitions
const ALGO_CODES = {
  bubble: `async function bubbleSort(arr) {
  for (let i = 0; i < arr.length; i++) {
    for (let j = 0; j < arr.length - i - 1; j++) {
      // Comparing arr[j] and arr[j+1]
      if (arr[j] > arr[j+1]) {
        // Swap arr[j] and arr[j+1]
        swap(arr, j, j + 1);
      }
    }
    // Element at arr.length - i - 1 is sorted
  }
}`,
  selection: `async function selectionSort(arr) {
  for (let i = 0; i < arr.length; i++) {
    let minIdx = i;
    for (let j = i + 1; j < arr.length; j++) {
      // Check if arr[j] < arr[minIdx]
      if (arr[j] < arr[minIdx]) {
        minIdx = j;
      }
    }
    if (minIdx !== i) {
      // Swap arr[i] and arr[minIdx]
      swap(arr, i, minIdx);
    }
    // Element at i is sorted
  }
}`,
  insertion: `async function insertionSort(arr) {
  for (let i = 1; i < arr.length; i++) {
    let key = arr[i];
    let j = i - 1;
    // Compare key with arr[j]
    while (j >= 0 && arr[j] > key) {
      // Shift arr[j] to arr[j+1]
      arr[j + 1] = arr[j];
      j = j - 1;
    }
    // Place key at arr[j+1]
    arr[j + 1] = key;
  }
}`
};

const ALGO_DESCRIPTIONS = {
  bubble: "Bubble Sort: Repeatedly steps through the list, compares adjacent elements and swaps them if they are in the wrong order. Large elements 'bubble' to the end.",
  selection: "Selection Sort: Divides the input list into two parts: the sublist of items already sorted and the sublist of items remaining to be sorted. It finds the smallest element in the unsorted sublist and swaps it with the leftmost unsorted element.",
  insertion: "Insertion Sort: Builds the final sorted array (or list) one item at a time. It assumes the first element is already sorted and then inserts each new element into its correct position."
};

// Map code lines for highlighting (0-indexed lines in the string above)
const HIGHLIGHT_MAP = {
  bubble: {
    compare: 4,
    swap: 6,
    sorted: 9
  },
  selection: {
    compare: 5,
    newMin: 6,
    swap: 10,
    sorted: 13
  },
  insertion: {
    selectKey: 2,
    compare: 5,
    shift: 7,
    insert: 11
  }
};

// Initialize
function init() {
  updateSpeed();
  updateAlgoInfo();
  populateVoices();
  if (speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = populateVoices;
  }
  generateArray();
  updateCodeDisplay();

  generateBtn.addEventListener('click', () => {
    if (isSorting) return; // Disable during sort
    generateArray();
  });

  startBtn.addEventListener('click', async () => {
    if (isSorting) return;
    isSorting = true;
    startBtn.disabled = true;
    generateBtn.disabled = true;
    algoSelect.disabled = true;
    stopBtn.disabled = false;

    currentAbortController = new AbortController();
    const signal = currentAbortController.signal;

    try {
      const algo = algoSelect.value;
      if (algo === 'bubble') await bubbleSort(signal);
      else if (algo === 'selection') await selectionSort(signal);
      else if (algo === 'insertion') await insertionSort(signal);

      await speak("Sorting completed.");
      infoPanel.innerText = "Available to sort again.";
    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('Sorting aborted');
        infoPanel.innerText = "Sorting stopped.";
        window.speechSynthesis.cancel();
      } else {
        console.error(error);
      }
    } finally {
      isSorting = false;
      startBtn.disabled = false;
      generateBtn.disabled = false;
      algoSelect.disabled = false;
      stopBtn.disabled = true;
    }
  });

  stopBtn.addEventListener('click', () => {
    if (currentAbortController) {
      window.speechSynthesis.cancel(); // Cancel immediately
      currentAbortController.abort();
    }
  });

  speedSlider.addEventListener('input', updateSpeed);
  algoSelect.addEventListener('change', () => {
    updateCodeDisplay();
    updateAlgoInfo();
  });
}

function populateVoices() {
  const voices = window.speechSynthesis.getVoices();
  voiceSelect.innerHTML = '<option value="">Default</option>';

  voices.forEach((voice, i) => {
    const option = document.createElement('option');
    option.value = i;
    option.textContent = `${voice.name} (${voice.lang})`;
    voiceSelect.appendChild(option);
  });
}

function updateSpeed() {
  // Inverse: Higher value = Lower delay
  // Slider 1-100. Delay 1000ms - 10ms
  const val = parseInt(speedSlider.value);
  delay = 1000 - (val * 9.5); // approx linear mapping
}

function updateAlgoInfo() {
  const algo = algoSelect.value;
  if (algoInfo) algoInfo.innerText = ALGO_DESCRIPTIONS[algo];
}

function updateCodeDisplay() {
  const algo = algoSelect.value;
  codeDisplay.textContent = ALGO_CODES[algo];
  // Reset highlighting
  codeDisplay.classList.remove('active-line');
}

function generateArray() {
  array = [];
  visualizerContainer.innerHTML = '';
  for (let i = 0; i < arraySize; i++) {
    // Random number between 10 and 100
    const value = Math.floor(Math.random() * 90) + 10;
    array.push(value);

    const bar = document.createElement('div');
    bar.classList.add('bar');
    bar.style.height = `${value * 3}px`; // Scale factor
    // Flexbox handles width

    // Label for bar
    const label = document.createElement('span');
    label.innerText = value;
    label.style.position = 'absolute';
    label.style.bottom = '-20px';
    label.style.fontSize = '10px';
    label.style.color = '#fff';
    // Only show labels if few bars
    // if (arraySize > 25) label.style.display = 'none';

    bar.appendChild(label);
    visualizerContainer.appendChild(bar);
  }
  if (infoPanel) infoPanel.innerText = "New array generated. Ready to sort.";
}

// Helper: Speak text
function speak(text) {
  return new Promise((resolve) => {
    if ('speechSynthesis' in window) {
      // Cancel previous speech to act in real-time
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.1; // Slightly faster but clear

      const selectedVoiceIdx = voiceSelect.value;
      if (selectedVoiceIdx !== '') {
        const voices = window.speechSynthesis.getVoices();
        utterance.voice = voices[selectedVoiceIdx];
      }

      utterance.onend = () => {
        resolve();
      };

      utterance.onerror = (e) => {
        console.error("Speech error:", e);
        resolve(); // Resolve anyway so we don't hang
      };

      window.speechSynthesis.speak(utterance);
    } else {
      console.warn("Speech Synthesis not supported");
      resolve();
    }
  });
}

// Helper: Sleep
function waitForDelay(signal) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(resolve, delay);
    if (signal) {
      signal.addEventListener('abort', () => {
        clearTimeout(timeout);
        reject(new DOMException('Aborted', 'AbortError'));
      });
    }
  });
}

// Helper: Highlight Code Line
function highlightLine(lineIndex) {
  // Split code into lines
  let lines = codeDisplay.textContent.split('\n');

  const formattedCode = lines.map((line, idx) => {
    if (idx === lineIndex) {
      return `<span class="active-line">${line}</span>`;
    }
    return line;
  }).join('\n');

  codeDisplay.innerHTML = formattedCode;
}

// ---------------- ALGORITHMS -----------------

async function bubbleSort(signal) {
  const bars = document.getElementsByClassName('bar');

  const s1 = speak("Starting Bubble Sort. I will compare adjacent pairs and swap them if they are in the wrong order.");
  await Promise.all([s1, waitForDelay(signal)]);

  for (let i = 0; i < array.length; i++) {
    for (let j = 0; j < array.length - i - 1; j++) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

      bars[j].classList.add('compare');
      bars[j + 1].classList.add('compare');

      highlightLine(HIGHLIGHT_MAP.bubble.compare);
      infoPanel.innerText = `Comparing ${array[j]} and ${array[j + 1]}`;

      const s2 = speak(`Is ${array[j]} greater than ${array[j + 1]}?`);
      await Promise.all([s2, waitForDelay(signal)]);

      if (array[j] > array[j + 1]) {
        infoPanel.innerText = `Yes, ${array[j]} > ${array[j + 1]}, so swap.`;
        highlightLine(HIGHLIGHT_MAP.bubble.swap);

        // Swap Visuals
        bars[j].style.height = `${array[j + 1] * 3}px`;
        bars[j].firstElementChild.innerText = array[j + 1];

        bars[j + 1].style.height = `${array[j] * 3}px`;
        bars[j + 1].firstElementChild.innerText = array[j];

        bars[j].classList.add('swap');
        bars[j + 1].classList.add('swap');

        const s3 = speak(`Swapping ${array[j]} and ${array[j + 1]}`);
        await Promise.all([s3, waitForDelay(signal)]);

        // Swap in array
        let temp = array[j];
        array[j] = array[j + 1];
        array[j + 1] = temp;

        bars[j].classList.remove('swap');
        bars[j + 1].classList.remove('swap');
      }

      bars[j].classList.remove('compare');
      bars[j + 1].classList.remove('compare');
    }
    bars[array.length - i - 1].classList.add('sorted');
    highlightLine(HIGHLIGHT_MAP.bubble.sorted);

    const s4 = speak(`${array[array.length - i - 1]} is now sorted.`);
    await Promise.all([s4, waitForDelay(signal)]);
  }
  // Last one
  bars[0].classList.add('sorted');
  await speak("The array is fully sorted.");
}

async function selectionSort(signal) {
  const bars = document.getElementsByClassName('bar');
  const sStart = speak("Starting Selection Sort. I will find the smallest number in the unsorted part and put it at the beginning.");
  await Promise.all([sStart, waitForDelay(signal)]);

  for (let i = 0; i < array.length; i++) {
    let minIdx = i;
    bars[i].classList.add('compare'); // Indicate current position

    for (let j = i + 1; j < array.length; j++) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

      bars[j].classList.add('compare');
      infoPanel.innerText = `Comparing current min ${array[minIdx]} with ${array[j]}`;
      highlightLine(HIGHLIGHT_MAP.selection.compare);

      await waitForDelay(signal); // No speak here usually, just wait

      if (array[j] < array[minIdx]) {
        if (minIdx !== i) bars[minIdx].classList.remove('swap'); // reset prev min visual
        minIdx = j;
        bars[minIdx].classList.add('swap'); // mark new min
        infoPanel.innerText = `Found new minimum: ${array[minIdx]}`;
        highlightLine(HIGHLIGHT_MAP.selection.newMin);

        const sNewMin = speak(`New minimum ${array[minIdx]}`);
        await Promise.all([sNewMin, waitForDelay(signal)]);
      }

      bars[j].classList.remove('compare');
    }

    if (minIdx !== i) {
      highlightLine(HIGHLIGHT_MAP.selection.swap);
      infoPanel.innerText = `Swapping ${array[i]} with min ${array[minIdx]}`;

      const sSwap = speak(`Swapping ${array[i]} with ${array[minIdx]}`);

      let temp = array[i];
      array[i] = array[minIdx];
      array[minIdx] = temp;

      bars[i].style.height = `${array[i] * 3}px`;
      bars[i].firstElementChild.innerText = array[i];

      bars[minIdx].style.height = `${array[minIdx] * 3}px`;
      bars[minIdx].firstElementChild.innerText = array[minIdx];

      await Promise.all([sSwap, waitForDelay(signal)]);
    }

    bars[minIdx].classList.remove('swap');
    bars[i].classList.remove('compare');
    bars[i].classList.add('sorted');
    highlightLine(HIGHLIGHT_MAP.selection.sorted);
  }
  await speak("Selection Sort Complete.");
}

async function insertionSort(signal) {
  const bars = document.getElementsByClassName('bar');
  const sStart = speak("Starting Insertion Sort. I will take each element and place it in its correct position among the previous ones.");
  await Promise.all([sStart, waitForDelay(signal)]);

  for (let i = 1; i < array.length; i++) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

    let key = array[i];
    let j = i - 1;

    bars[i].classList.add('swap'); // Key element
    infoPanel.innerText = `Selected key ${key}`;
    highlightLine(HIGHLIGHT_MAP.insertion.selectKey);

    const sKey = speak(`Selected key ${key}`);
    await Promise.all([sKey, waitForDelay(signal)]);

    while (j >= 0 && array[j] > key) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

      highlightLine(HIGHLIGHT_MAP.insertion.compare);
      infoPanel.innerText = `Is ${array[j]} > ${key}?`;

      const sShift = speak(`Yes, ${array[j]} is larger than ${key}, so shifting it right.`);
      bars[j].classList.add('compare');

      // Visual Shift
      array[j + 1] = array[j];
      bars[j + 1].style.height = `${array[j] * 3}px`;
      bars[j + 1].firstElementChild.innerText = array[j];

      highlightLine(HIGHLIGHT_MAP.insertion.shift);
      bars[j].classList.remove('compare');

      j = j - 1;
      await Promise.all([sShift, waitForDelay(signal)]);
    }

    array[j + 1] = key;
    bars[j + 1].style.height = `${key * 3}px`;
    bars[j + 1].firstElementChild.innerText = key;

    highlightLine(HIGHLIGHT_MAP.insertion.insert);
    infoPanel.innerText = `Inserted ${key} at index ${j + 1}`;

    const sInsert = speak(`Inserted ${key}.`);

    bars[i].classList.remove('swap');
    // Mark sorted up to i
    for (let k = 0; k <= i; k++) bars[k].classList.add('sorted');

    await Promise.all([sInsert, waitForDelay(signal)]);
  }
  await speak("Insertion Sort Complete.");
}

// Start
init();
