// Render the project list and social copy in Vercel's checkout.
// Local development still works by serving the repo as-is.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

import {projectList} from './projects.js';

export function fill(html, entries) {
  const {rows,archive,summary}=projectList(entries, key => existsSync('stills/'+key+'.webp'));
  return html.replace(/(<ul class="now" id="now" data-built=")[^"]*">[\s\S]*?<\/ul>/,
      (_,start)=>start+'yes">\n'+rows+'\n</ul>')
    .replace(/<div id="shelf">[\s\S]*?<\/div>/,()=>'<div id="shelf">'+archive+'</div>')
    .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*"/g,
      (_,start)=>start+summary+'"');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const projects = JSON.parse(readFileSync('projects.json','utf8'));
  const page = fill(readFileSync('index.html','utf8'),projects);
  writeFileSync('index.html',page);
}
