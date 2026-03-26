async function test() {
  const res = await fetch('https://api.microlink.io/?url=https://www.theverge.com/2023/10/24/23929829/apple-event-scary-fast-mac-m3-imac-macbook-pro');
  const data = await res.json();
  console.log(data);
}
test();
