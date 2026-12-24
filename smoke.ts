import { execute } from "./db";
console.log(await execute({ action: "read" }, ""));
