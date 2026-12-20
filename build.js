const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

async function build() {
  const output = path.join(__dirname, 'dist');
  await fs.mkdir(output, { recursive: true });
  for (const name of ['index.html', 'styles.css', 'app.js', 'speech.js', 'music.js', 'assets', 'sides']) {
    await fs.cp(path.join(__dirname, name), path.join(output, name), { recursive: true });
  }
  const names = (await fs.readdir(path.join(__dirname, 'sides')))
    .filter(name => /^\d+-.*\.md$/i.test(name))
    .sort((a, b) => Number(a.split('-')[0]) - Number(b.split('-')[0]) || a.localeCompare(b));
  const slides = await Promise.all(names.map(async name => ({ name, markdown: await fs.readFile(path.join(__dirname, 'sides', name), 'utf8') })));
  await fs.writeFile(path.join(output, 'slides.json'), JSON.stringify(slides));
  const html = await fs.readFile(path.join(output, 'index.html'), 'utf8');
  let versionedHtml=html.replace('<html lang="en">', '<html lang="en" data-static="true">');
  for(const filename of ['styles.css','app.js','speech.js','music.js']){
    const hash=crypto.createHash('sha256').update(await fs.readFile(path.join(output,filename))).digest('hex').slice(0,12);
    versionedHtml=versionedHtml.replace(`"${filename}"`,`"${filename}?v=${hash}"`);
  }
  await fs.writeFile(path.join(output, 'index.html'), versionedHtml);
  await fs.writeFile(path.join(output, '.nojekyll'), '');
  console.log(`Built ${slides.length} slides for static hosting in dist/`);
}
build().catch(error => { console.error(error); process.exitCode = 1; });
