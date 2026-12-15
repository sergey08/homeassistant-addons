// Preserve upstream task/background gating and native readiness; replace only the HA Workspace adapter.
// HA uses its authenticated remote launcher and upstream command recovery, not the native Docker lifecycle.
import {readFileSync,writeFileSync} from 'node:fs';
const file='/app/src/server/composition.ts';
let source=readFileSync(file,'utf8');
const imported="import { createDockerWorkspace } from '../providers/docker/index.ts';";
const block=`    workspace: createDockerWorkspace({
      container: env.WORKSPACE_CONTAINER || 'nod-workspace',
      workspaceRoot: join(dataRoot, 'workspaces'),
      ready: computer?.ready,
      available: computer?.available,
    }),`;
if(source.split(imported).length!==2||source.split(block).length!==2)throw Error('Workspace composition anchor changed');
source=source.replace(imported,imported+"\nimport { createHaWorkspace } from '/app/workspace-runtime.mjs';");
source=source.replace(block,`    workspace: env.NOD_HA_WORKSPACE_REMOTE === '1'
      ? createHaWorkspace({
          container: env.WORKSPACE_CONTAINER || 'nod-workspace-unavailable',
          workspaceRoot: join(dataRoot, 'workspaces'),
        })
      : createDockerWorkspace({
          container: env.WORKSPACE_CONTAINER || 'nod-workspace',
          workspaceRoot: join(dataRoot, 'workspaces'),
          ready: computer?.ready,
          available: computer?.available,
        }),`);
writeFileSync(file,source);
console.log('NOD_HA_WORKSPACE_COMPOSITION_PATCH_OK');


// Keep file operations fail-closed, but preserve a small allowlist of actionable
// failure categories. Upstream otherwise turns these into one generic message.
// Never include user filenames, raw stderr, or arbitrary exception details.
const dockerFile='/app/src/providers/docker/index.ts';
let docker=readFileSync(dockerFile,'utf8');
const errorsAnchor="  ['too_large', 'The workspace file is larger than the allowed size.'],";
if(docker.split(errorsAnchor).length!==2)throw Error('Workspace file error map changed');
docker=docker.replace(errorsAnchor,()=>errorsAnchor+[
  "",
  "  ['missing_parent', 'The workspace directory is unavailable. Reopen the task and try again.'],",
  "  ['permission', 'Workspace file access was denied.'],",
  "  ['space', 'There is not enough workspace disk space.'],",
  "  ['invalid_file', 'The workspace file operation rejected the file or path.'],",
  "  ['Not enough available host memory. Retry when resources are available.', 'Not enough available host memory for the workspace file operation.'],",
  "  ['Not enough available container memory. Retry when resources are available.', 'Not enough available container memory for the workspace file operation.'],",
  "  ['Not enough available workspace disk space. Retry when resources are available.', 'Not enough available workspace disk space.'],",
  "  ['Unable to verify available workspace resources. Retry when resources are available.', 'Workspace resources could not be verified.'],",
].join('\n'));
for(const [start,end,missing] of [
  ['export const artifactReadProgram =', 'export const artifactWriteProgram =','missing'],
  ['export const artifactWriteProgram =','export function createDockerWorkspace','missing_parent'],
]){
  const from=docker.indexOf(start),to=docker.indexOf(end);
  if(from<0||to<=from)throw Error('Workspace helper anchor changed');
  let helper=docker.slice(from,to);
  const old=missing==='missing'?"except FileNotFoundError:\n fail('missing')\nexcept Exception:\n sys.exit(1)":"except Exception:\n sys.exit(1)";
  if(helper.split(old).length!==2)throw Error('Workspace helper exception anchor changed');
  const replacement=[
    'except FileNotFoundError:',
    " sys.stderr.write('"+missing+"'); sys.exit(1)",
    'except PermissionError:',
    " sys.stderr.write('permission'); sys.exit(1)",
    'except OSError as error:',
    " sys.stderr.write('space' if error.errno in (28,122) else 'invalid_file'); sys.exit(1)",
    'except Exception:',
    " sys.stderr.write('invalid_file'); sys.exit(1)",
  ].join('\n');
  helper=helper.replace(old,()=>replacement);
  docker=docker.slice(0,from)+helper+docker.slice(to);
}
writeFileSync(dockerFile,docker);
console.log('NOD_HA_WORKSPACE_FILE_DIAGNOSTICS_PATCH_OK');


// Preserve safe failure classification for confirmed helper exits. Do not log
// stderr, paths, input bytes, or unrelated task commands.
const oldHelper="    if (result.exitCode)\n      throw new Error(\n        artifactReadFailures.get(result.stderr.toString().trim()) ??\n          'The workspace file operation failed.',\n      );";
if(docker.split(oldHelper).length!==2)throw Error('Workspace helper result anchor changed');
docker=docker.replace(oldHelper,()=>[
  '    if (result.exitCode) {',
  '      const output = result.stderr.toString().trim();',
  '      const known = artifactReadFailures.get(output);',
  '      const kind = known ? "known" : !output ? "empty-stderr" : /\\[Errno 11\\]|BlockingIOError|Resource temporarily unavailable/.test(output) ? "process-resource" : /JSONDecodeError|UnicodeDecodeError/.test(output) ? "invalid-input" : /MemoryError|Cannot allocate memory/.test(output) ? "memory" : "unclassified-stderr";',
  '      const operation = program === artifactWriteProgram ? "write" : "read";',
  '      throw Object.assign(new Error(known ?? ("The workspace file operation failed (" + operation + "; " + kind + "; exit " + result.exitCode + ").")), { code: operation === "write" ? "NOD_HA_WORKSPACE_WRITE_FAILED" : "NOD_HA_WORKSPACE_READ_FAILED" });',
  '    }',
].join('\n'));
writeFileSync(dockerFile,docker);

// Nod has already saved the transcript and original private artifact before
// stageUploads. A confirmed Workspace copy failure must not stop a standalone
// voice conversation, but ordinary files, cancellations and transport faults
// keep the existing behavior.
const threadFile='/app/src/server/thread.ts';
let thread=readFileSync(threadFile,'utf8');
const anchor="import ";
if(!thread.startsWith(anchor))throw Error('Thread import anchor changed');
thread="import { canContinueTranscribedRecording } from '/app/workspace-runtime.mjs';\n"+thread;
function one(old,replacement){
  if(thread.split(old).length!==2)throw Error('Voice staging anchor changed: '+old);
  thread=thread.replace(old,()=>replacement);
}
one("      inputAttachments: StoredAttachment[] = [],\n    ) => {","      inputAttachments: StoredAttachment[] = [],\n      transcribed = false,\n    ) => {");
one("          if (signal.aborted || dependencies.workspaceAvailable?.() !== false) throw error;\n          logFailure('attachment_staging_skipped', error, { threadId, turnId });",[
  "          if (process.env.NOD_HA_WORKSPACE_REMOTE === '1' && canContinueTranscribedRecording({error,signal,transcribed,items,inputAttachments,upload})) {",
  "            logFailure('voice_attachment_workspace_copy_failed', error, { threadId, turnId });",
  "            return undefined;",
  "          }",
  "          if (signal.aborted || dependencies.workspaceAvailable?.() !== false) throw error;",
  "          logFailure('attachment_staging_skipped', error, { threadId, turnId });",
].join('\n'));
one("const attachments = await stageUploads(loaded.uploads, loaded.inputAttachments);","const attachments = await stageUploads(loaded.uploads, loaded.inputAttachments, loaded.audioCaption !== undefined);");
one("attachments: await stageUploads(uploads, loadedMessage.inputAttachments),","attachments: await stageUploads(uploads, loadedMessage.inputAttachments, loadedMessage.audioCaption !== undefined),");
writeFileSync(threadFile,thread);
console.log('NOD_HA_TRANSCRIBED_VOICE_FALLBACK_PATCH_OK');
