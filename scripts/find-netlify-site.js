const { execSync } = require('child_process');

try {
  const output = execSync('npx netlify api listSites', { encoding: 'utf-8' });
  const sites = JSON.parse(output);
  console.log(`Found ${sites.length} sites in total.`);
  for (const site of sites) {
    console.log(`- Name: ${site.name} | ID: ${site.id} | URL: ${site.url} | Custom Domain: ${site.custom_domain}`);
  }
} catch (err) {
  console.error('Error running script:', err);
}
