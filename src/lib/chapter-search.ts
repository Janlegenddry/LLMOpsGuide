import { knowledgeHref } from './library-taxonomy.ts';
type Chapter = {id:string;title:string;lead?:string};
type Book = {id:string;title:string;chapters:Chapter[]};
export type SearchEntry = {title:string;description:string;href:string;section:string;search:string};
export function chapterSearchRecords(books:Book[],base:string):SearchEntry[] {
  return books.flatMap(book=>book.chapters.map((chapter,index)=>({
    title:chapter.title,
    description:chapter.lead || '打开该阅读单元，查看完整正文与原稿（如有）。',
    href:knowledgeHref('/knowledge/'+book.id+'/'+chapter.id+'/',base),
    section:'白皮书章节 · '+book.title+' · '+(index+1)+'/'+book.chapters.length,
    // Do not use the parent summary/topics or entire manuscript: these would
    // make every chapter hit the same generic words and mask precise matches.
    search:[chapter.title,chapter.lead||'',book.title].join(' '),
  })));
}
