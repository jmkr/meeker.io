// Shared by the build and a locally served checkout. Image names stay local.
function escape(text) {
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;');
}

export function projectList(entries, hasStill = () => true) {
  if (!Array.isArray(entries) || !entries.length) throw Error('Missing projects');
  const rows=[],shelf=[],names=[];
  for(const {name,url,model,retired} of entries){
    if(typeof name!=='string'||!name.trim()) throw Error('Missing project name');
    const title=escape(name);
    const key=typeof model==='string' && /^[a-z0-9_-]+$/.test(model)?model:'';
    const image=key && hasStill(key)?key:'sign';
    const photo='<img loading="lazy" width="132" height="100" alt="" src="stills/'+image+'.webp">';
    const closed=retired===true && !url;
    if(!closed && (typeof url!=='string'||!/^https:\/\//.test(url)||new URL(url).protocol!=='https:'))
      throw Error('Check the HTTPS URL for '+name);
    if(retired===true){
      const item=photo+'<span>'+title+'</span>';
      shelf.push('<li>'+(closed?item:'<a href="'+escape(url)+'">'+item+'</a>')+'</li>');
      continue;
    }
    names.push(title);
    rows.push('<li data-model="'+key+'"><a href="'+escape(url)+'">'+title+'</a><noscript>'+photo+'</noscript></li>');
  }
  const archive=shelf.length?'<details><summary>On the shelf</summary><ul>'+shelf.join('')+'</ul></details>':'';
  const summary=names.length?names.slice(0,5).join(', ')+'.':'John Meeker’s workshop.';
  return {rows:rows.join('\n'),archive,summary};
}
