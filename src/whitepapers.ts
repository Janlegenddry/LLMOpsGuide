import {validateWhitepaperBook} from './lib/whitepaper-store.mjs';
import {resolve} from 'node:path';
import notices from './content/whitepaper-notices.json';
export const whitepaperNotices=notices.books;
import type { AnimationNode,AnimationEdge } from './lib/mechanism-animation';
export type WhitepaperDiagram={title:string;nodes:AnimationNode[];edges:AnimationEdge[]};
export type WhitepaperChapter={id:string;title:string;html:string;diagram?:WhitepaperDiagram|null;lead?:string;editionAnchor?:string;editionInteractive?:boolean};
export type WhitepaperBook={kind?:'model-study'|'component-study'|'component-review'|'source-profile';id:string;title:string;summary:string;institution:string;source:{title:string;url:string};publishedAt:string|null;topics:string[];keywords:string[];commit?:string;license?:string;licenseUrl?:string;preparedAt?:string;scope?:string;editionUrl?:string;chapters:WhitepaperChapter[];diagram?:WhitepaperDiagram|null;assets:string[];publicationApproved:true;containsPrivateData:false};
const modules=import.meta.glob('./content/whitepapers/*.json',{eager:true,import:'default'});
export const whitepapers:WhitepaperBook[]=Object.values(modules).map(b=>validateWhitepaperBook(b,{publicRoot:resolve('public')}));

const legacyModules=import.meta.glob('./content/whitepaper-archives/*.json',{eager:true,import:'default'});
export const archivedWhitepapers:WhitepaperBook[]=Object.values(legacyModules).map(b=>validateWhitepaperBook(b,{publicRoot:resolve('public')}));
