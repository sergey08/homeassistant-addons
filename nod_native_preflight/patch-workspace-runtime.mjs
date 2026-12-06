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
