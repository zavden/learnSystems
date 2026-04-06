import { completeFromList, snippetCompletion } from '@codemirror/autocomplete';
import { StreamLanguage } from '@codemirror/language';

const C_COMPLETIONS = [
  snippetCompletion('#include <${stdio.h}>', { label: '#include', type: 'snippet', detail: 'Header' }),
  snippetCompletion('printf("${format}\\n"${, args});', { label: 'printf', type: 'snippet', detail: 'Print formatted' }),
  snippetCompletion('fprintf(stderr, "${msg}\\n");', { label: 'fprintf', type: 'snippet', detail: 'Print to stderr' }),
  snippetCompletion('int main(void) {\n\t${}\n\treturn 0;\n}', { label: 'main', type: 'snippet', detail: 'Entry point' }),
  snippetCompletion('for (int ${i} = 0; ${i} < ${n}; ${i}++) {\n\t${}\n}', { label: 'for', type: 'snippet', detail: 'Loop' }),
  snippetCompletion('while (${condition}) {\n\t${}\n}', { label: 'while', type: 'snippet', detail: 'Loop' }),
  snippetCompletion('if (${condition}) {\n\t${}\n}', { label: 'if', type: 'snippet', detail: 'Conditional' }),
  snippetCompletion('typedef struct {\n\t${}\n} ${Name};', { label: 'typedef struct', type: 'snippet', detail: 'Struct type' }),
  snippetCompletion('malloc(${n} * sizeof(${type}))', { label: 'malloc', type: 'snippet', detail: 'Allocate memory' }),
  snippetCompletion('sizeof(${type})', { label: 'sizeof', type: 'snippet', detail: 'Size of type' }),
];

const RUST_COMPLETIONS = [
  snippetCompletion('fn ${name}(${params}) -> ${ReturnType} {\n\t${}\n}', { label: 'fn', type: 'snippet', detail: 'Function' }),
  snippetCompletion('fn main() {\n\t${}\n}', { label: 'fn main', type: 'snippet', detail: 'Entry point' }),
  snippetCompletion('println!("${}"${, args});', { label: 'println!', type: 'snippet', detail: 'Print line' }),
  snippetCompletion('eprintln!("${}"${, args});', { label: 'eprintln!', type: 'snippet', detail: 'Print to stderr' }),
  snippetCompletion('let ${name}: ${Type} = ${value};', { label: 'let', type: 'snippet', detail: 'Binding' }),
  snippetCompletion('let mut ${name} = ${value};', { label: 'let mut', type: 'snippet', detail: 'Mutable binding' }),
  snippetCompletion('for ${item} in ${iter} {\n\t${}\n}', { label: 'for', type: 'snippet', detail: 'Iterator loop' }),
  snippetCompletion('match ${expr} {\n\t${pattern} => ${},\n\t_ => ${},\n}', { label: 'match', type: 'snippet', detail: 'Pattern match' }),
  snippetCompletion('struct ${Name} {\n\t${field}: ${Type},\n}', { label: 'struct', type: 'snippet', detail: 'Struct' }),
  snippetCompletion('impl ${Type} {\n\t${}\n}', { label: 'impl', type: 'snippet', detail: 'Implementation' }),
  snippetCompletion('#[derive(${Debug})]', { label: '#[derive]', type: 'snippet', detail: 'Derive macro' }),
  snippetCompletion('if let Some(${val}) = ${option} {\n\t${}\n}', { label: 'if let Some', type: 'snippet', detail: 'Unwrap option' }),
  snippetCompletion('.unwrap_or(${default})', { label: '.unwrap_or', type: 'snippet', detail: 'Default value' }),
  snippetCompletion('use ${std}::${module};', { label: 'use', type: 'snippet', detail: 'Import' }),
];

const GO_COMPLETIONS = [
  snippetCompletion('func ${name}(${params}) ${returnType} {\n\t${}\n}', { label: 'func', type: 'snippet', detail: 'Function' }),
  snippetCompletion('func main() {\n\t${}\n}', { label: 'func main', type: 'snippet', detail: 'Entry point' }),
  snippetCompletion('fmt.Println(${value})', { label: 'fmt.Println', type: 'snippet', detail: 'Print line' }),
  snippetCompletion('fmt.Printf("${format}\\n"${, args})', { label: 'fmt.Printf', type: 'snippet', detail: 'Print formatted' }),
  snippetCompletion('fmt.Errorf("${message}: %w", ${err})', { label: 'fmt.Errorf', type: 'snippet', detail: 'Wrap error' }),
  snippetCompletion('if err != nil {\n\t${return err}\n}', { label: 'iferr', type: 'snippet', detail: 'Error check' }),
  snippetCompletion('for ${i} := 0; ${i} < ${n}; ${i}++ {\n\t${}\n}', { label: 'for i', type: 'snippet', detail: 'Index loop' }),
  snippetCompletion('for ${_, item} := range ${slice} {\n\t${}\n}', { label: 'for range', type: 'snippet', detail: 'Range loop' }),
  snippetCompletion('type ${Name} struct {\n\t${Field} ${Type}\n}', { label: 'type struct', type: 'snippet', detail: 'Struct' }),
  snippetCompletion('type ${Name} interface {\n\t${Method}() ${ReturnType}\n}', { label: 'type interface', type: 'snippet', detail: 'Interface' }),
  snippetCompletion('func (${r} ${Receiver}) ${Method}() ${ReturnType} {\n\t${}\n}', { label: 'method', type: 'snippet', detail: 'Method' }),
  snippetCompletion('switch ${expr} {\ncase ${value}:\n\t${}\ndefault:\n\t${}\n}', { label: 'switch', type: 'snippet', detail: 'Switch' }),
  snippetCompletion('go func() {\n\t${}\n}()', { label: 'go func', type: 'snippet', detail: 'Goroutine' }),
  snippetCompletion('${name} := make(chan ${Type})', { label: 'make chan', type: 'snippet', detail: 'Channel' }),
];

const JS_COMPLETIONS = [
  snippetCompletion('function ${name}(${params}) {\n\t${}\n}', { label: 'function', type: 'snippet', detail: 'Function' }),
  snippetCompletion('const ${name} = (${params}) => {\n\t${}\n};', { label: 'arrow', type: 'snippet', detail: 'Arrow function' }),
  snippetCompletion('async function ${name}(${params}) {\n\t${}\n}', { label: 'async function', type: 'snippet', detail: 'Async function' }),
  snippetCompletion('console.log(${value});', { label: 'console.log', type: 'snippet', detail: 'Debug output' }),
  snippetCompletion('console.error(${value});', { label: 'console.error', type: 'snippet', detail: 'Error output' }),
  snippetCompletion('for (const ${item} of ${items}) {\n\t${}\n}', { label: 'for...of', type: 'snippet', detail: 'Loop' }),
  snippetCompletion('if (${condition}) {\n\t${}\n}', { label: 'if', type: 'snippet', detail: 'Conditional' }),
  snippetCompletion('try {\n\t${}\n} catch (${err}) {\n\t${}\n}', { label: 'try...catch', type: 'snippet', detail: 'Error handling' }),
  snippetCompletion('import { ${name} } from \'${module}\';', { label: 'import', type: 'snippet', detail: 'ES import' }),
  snippetCompletion('export function ${name}(${params}) {\n\t${}\n}', { label: 'export function', type: 'snippet', detail: 'Export function' }),
  snippetCompletion('const ${data} = await ${promise};', { label: 'await', type: 'snippet', detail: 'Await promise' }),
  snippetCompletion('setTimeout(() => {\n\t${}\n}, ${300});', { label: 'setTimeout', type: 'snippet', detail: 'Delayed callback' }),
  snippetCompletion('import { readFile, writeFile } from \'node:fs/promises\';', { label: 'import fs', type: 'snippet', detail: 'Node fs import' }),
  snippetCompletion('JSON.stringify(${value}, null, 2)', { label: 'JSON.stringify', type: 'snippet', detail: 'Serialize' }),
  snippetCompletion('JSON.parse(${text})', { label: 'JSON.parse', type: 'snippet', detail: 'Deserialize' }),
];

const completionsByLang = {
  c: completeFromList(C_COMPLETIONS),
  cpp: completeFromList(C_COMPLETIONS),
  h: completeFromList(C_COMPLETIONS),
  rust: completeFromList(RUST_COMPLETIONS),
  go: completeFromList(GO_COMPLETIONS),
  javascript: completeFromList(JS_COMPLETIONS),
  js: completeFromList(JS_COMPLETIONS),
  typescript: completeFromList(JS_COMPLETIONS),
  ts: completeFromList(JS_COMPLETIONS),
};

export function getCompletionSource(lang) {
  return completionsByLang[lang] || null;
}
