// HA adapter: reuse upstream lifecycle/IO and launch commands only in Workspace.
import {createCommandWorkspace} from './src/providers/docker/index.ts';
import {runWorkspaceCommand,retireWorkspaceBot} from './src/providers/docker/command.ts';
import {createRemoteWorkspaceLauncher} from './workspace-launcher.mjs';
export function createHaWorkspace({workspaceRoot,container='nod-workspace-unavailable'}){
  const launcher=createRemoteWorkspaceLauncher();
  const workspace=createCommandWorkspace({
    workspaceRoot,
    instructions:'Isolated Home Assistant Workspace. Node, Python, LibreOffice, ffmpeg, OCR and document libraries are installed. Use /opt/nod-artifacts/bin/python for python-docx, openpyxl and pypdf. Network access is disabled here; use the browser for public websites. No connected CLIs, host Docker, Home Assistant files or server credentials are available. Keep outputs in this task workspace. Commands have a ten-minute hard deadline and a 16 MiB output limit. Additional bots use separate unprivileged Linux UIDs; files remain readable for upstream attachment handling but writable only by their owners.',
    retireBot:(threadId,bot)=>retireWorkspaceBot({container,threadId,bot,spawn:launcher}),
    runCommand:(threadId,args,input)=>runWorkspaceCommand({
      ...input,container,threadId,args,spawn:launcher,
      // Pi sandbox defaults can exceed the worker's protocol limit.
      timeoutMs:Math.min(input.timeoutMs??30000,600000),
      maxBytes:Math.min(input.maxBytes??16*1024*1024,16*1024*1024),
    }),
  });
  console.log('NOD_HA_WORKSPACE_RUNTIME_CONNECTED');
  return workspace;
}

// Only the sole, already-transcribed recording in the current request can
// continue after a confirmed file-helper failure. The original owner-scoped
// artifact remains available to the native audio reader; never invent a path.
export function canContinueTranscribedRecording({error,signal,transcribed,items,inputAttachments,upload}){
  return !signal.aborted && transcribed === true &&
    items.length === 1 && inputAttachments.length === 1 &&
    inputAttachments[0].id === upload.id && items[0].id === upload.id &&
    typeof upload.mime_type === 'string' && upload.mime_type.startsWith('audio/') &&
    error instanceof Error && error.code === 'NOD_HA_WORKSPACE_WRITE_FAILED';
}
