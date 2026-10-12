import chunk1 from './saliente-smartlife/chunk-1.txt?raw';
import chunk2 from './saliente-smartlife/chunk-2.txt?raw';
import chunk3 from './saliente-smartlife/chunk-3.txt?raw';
import chunk4 from './saliente-smartlife/chunk-4.txt?raw';
import chunk5 from './saliente-smartlife/chunk-5.txt?raw';
import chunk6 from './saliente-smartlife/chunk-6.txt?raw';

const base64 = [chunk1, chunk2, chunk3, chunk4, chunk5, chunk6]
  .map((chunk) => chunk.trim())
  .join('');

export const SALIENTE_SMARTLIFE_SRC = `data:image/webp;base64,${base64}`;
