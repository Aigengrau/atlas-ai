import { evaluate } from '../src/evaluations.ts'
import { scripted } from '../src/demo.ts'
const report = await evaluate(scripted(), new AbortController().signal)
console.log(JSON.stringify(report, null, 2))
if (report.scores.some((s) => !s.pass)) process.exitCode = 1
