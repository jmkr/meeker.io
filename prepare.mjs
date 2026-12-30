// Render the project list and social copy in Vercel's checkout.
// Local development still works by serving the repo as-is.
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

function escape(text) {
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;');
}

export function fill(html, entries) {
  if (!Array.isArray(entries) || !entries.length) throw Error('Missing projects');
  const links = entries.map(({name,url,blurb,model}) => {
    if (typeof name !== 'string' || !name.trim() || !/^https:\/\//.test(url) ||
        new URL(url).protocol !== 'https:') throw Error('Check the project name and HTTPS URL');
    const note = blurb ? '<p>'+escape(blurb)+'</p>' : '';
    const key = typeof model === 'string' ? escape(model) : '';
    return '<li data-model="'+key+'"><a href="'+escape(url)+'">'+escape(name)+'</a>'+note+'</li>';
  });
  const summary = entries.slice(0,5).map(p=>escape(p.name)).join(', ')+'.';
  return html.replace(/(<ul class="now" id="now">)[\s\S]*?<\/ul>/,
    (_,start)=>start+'\n'+links.join('\n')+'\n</ul>')
    .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*"/g,
      (_,start)=>start+summary+'"');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const projects = JSON.parse(readFileSync('projects.json','utf8'));
  const page = fill(readFileSync('index.html','utf8'),projects);
  writeFileSync('index.html',page);
}
