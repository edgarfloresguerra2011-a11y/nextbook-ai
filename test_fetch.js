const fetch = require('node-fetch');

async function testFetch() {
  try {
    console.log('Fetching image...');
    const url = 'https://image.pollinations.ai/prompt/professional%20dog%20bakery%20Introducci%C3%B3n%20al%20Mundo%20de%20los%20Snacks%20Caninos?width=1024&height=1024&nologo=true&seed=94406';
    const res = await fetch(url);
    console.log('Status:', res.status);
    const buf = await res.arrayBuffer();
    console.log('Bytes:', buf.byteLength);
  } catch (e) {
    console.error('Fetch failed:', e);
  }
}

testFetch();
