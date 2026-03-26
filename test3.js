async function test() {
  const res = await fetch('https://api.rss2json.com/v1/api.json?rss_url=http://feeds.bbci.co.uk/news/rss.xml');
  const data = await res.json();
  console.log(data.items[0]);
}
test();
