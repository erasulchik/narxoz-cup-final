// GitHub's browser uploader may skip dotfiles. Restore the local ignore rules after installation.
const fs = require("node:fs");
const path = require("node:path");
const target = path.join(__dirname, ".gitignore");
const rules = `node_modules/
.env
*.log
`;
if (!fs.existsSync(target)) fs.writeFileSync(target, rules, { flag: "wx" });
