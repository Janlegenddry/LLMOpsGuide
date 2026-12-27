import {renderers as pd,sourceNotes as pdNotes} from './harnessworld-rich-pd.mjs';
import {renderers as parallel,sourceNotes as parallelNotes} from './harnessworld-rich-parallel.mjs';
import {renderers as gpu,sourceNotes as gpuNotes} from './harnessworld-rich-gpu.mjs';
import {renderers as kv,sourceNotes as kvNotes} from './harnessworld-rich-kv.mjs';
import {renderers as model,sourceNotes as modelNotes} from './harnessworld-rich-model.mjs';
export const richRenderers={...pd,...parallel,...gpu,...kv,...model};
export const richSourceNotes={...pdNotes,...parallelNotes,...gpuNotes,...kvNotes,...modelNotes};
