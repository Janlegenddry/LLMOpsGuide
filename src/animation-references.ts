import data from './content/animation-references.json';
import { validateAnimationReferences } from './lib/animation-references.mjs';
export const animationReferences=validateAnimationReferences(data) as typeof data;
