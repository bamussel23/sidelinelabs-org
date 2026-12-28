import { readFileSync } from "node:fs";
import { validate } from "./public/schema.mjs";
console.log(
  validate(JSON.parse(readFileSync(process.argv[2])), "owner").length,
  "owner entries validated",
);
