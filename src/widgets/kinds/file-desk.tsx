// A desk of files and folders. Tap a file to open it; from there it can get a new name, or go into a folder. With
// `stamps` there is also a page to make a picture on, which is only kept if it is saved before it is closed.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import type { IconName } from "../../core/content/icon-names";
import { close, type DeskWork, type FileItem, isSaved, MINE, MOST_STAMPS, moveTo, openFile, rename, save, stamp } from "../../core/files/files";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const words = (icon: IconName) => icon.replaceAll("-", " ");

export const widget = defineWidget("file-desk", ({ spec, onAnswer, onWork }) => {
  const { folders = [], names = [], stamps } = spec;
  const [work, setWork] = useState<DeskWork>(spec.start);
  const [folder, setFolder] = useState<string>(); // the folder being looked into
  const [asking, setAsking] = useState<"name" | "folder">();
  const change = (next: DeskWork, ask?: "name" | "folder") => {
    setWork(next);
    setAsking(ask);
    onWork?.(next);
  };
  const { files, page } = work;
  const file = files.find((f) => f.id === work.open);
  const drawing = page !== undefined;
  const title = file?.name ?? (drawing ? (isSaved(work) && files.find((f) => f.id === MINE)?.name) || "New page" : (folder ?? "My files"));
  const here = files.filter((f) => f.folder === folder);

  const choices = (what: string, options: readonly string[], onPick: (x: string) => void, icon?: IconName) => (
    <div className="fd-ask" role="group" aria-label={what}>
      <b>{what}</b>
      <div className="db-choices">
        {options.map((x) => (
          <button key={x} type="button" onClick={() => onPick(x)}>
            {icon && <img src={iconUrl(icon)} alt="" />}
            {x}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="widget-choice fd">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="fd-window" role="group" aria-label={title}>
        <div className="fd-top">
          {folder && !file && !drawing && (
            <button type="button" className="fd-back" onClick={() => setFolder(undefined)}>
              ◀ My files
            </button>
          )}
          <b>{title}</b>
          {(file || drawing) && (
            <button type="button" className="fd-close" onClick={() => change(close(work))}>
              Close ✕
            </button>
          )}
        </div>
        {file || drawing ? (
          <Paper icons={page ?? file!.picture} />
        ) : (
          <div className="fd-items">
            {!folder &&
              folders.map((x) => (
                <button key={x} type="button" className="fd-item" aria-label={`the folder ${x}`} onClick={() => setFolder(x)}>
                  <img src={iconUrl("file-folder")} alt="" />
                  {x}
                  <small>{files.filter((f) => f.folder === x).length}</small>
                </button>
              ))}
            {here.map((f) => (
              <FileButton key={f.id} file={f} onOpen={() => change(openFile(work, f.id))} />
            ))}
            {!here.length && (folder || !folders.length) && <p className="fd-empty">There's nothing here.</p>}
          </div>
        )}
      </div>

      {drawing && stamps && (
        <div className="fd-stamps" role="group" aria-label="pictures to add">
          {stamps.map((x) => (
            <button key={x} type="button" aria-label={words(x)} disabled={page.length >= MOST_STAMPS} onClick={() => change(stamp(work, x))}>
              <img src={iconUrl(x)} alt="" />
            </button>
          ))}
        </div>
      )}
      {asking === "name" && file && file.id !== MINE && choices("Choose a new name", names, (x) => change(rename(work, file.id, x)))}
      {asking === "name" && drawing && choices("Give it a name", names, (x) => change(save(work, x)))}
      {asking === "folder" && file && choices("Which folder?", folders, (x) => change(close(moveTo(work, file.id, x))), "file-folder")}

      <div className="fd-tools w-check">
        {stamps && !drawing && !file && (
          <Button className="btn btn-soft" onClick={() => change({ ...work, page: [] })}>
            New page
          </Button>
        )}
        {drawing && spec.saving !== false && (
          <Button className="btn btn-soft" disabled={!page.length || isSaved(work)} onClick={() => setAsking("name")}>
            {isSaved(work) ? "Saved ✓" : "💾 Save"}
          </Button>
        )}
        {file && file.id !== MINE && names.length > 0 && !asking && (
          <Button className="btn btn-soft" onClick={() => setAsking("name")}>
            Change its name
          </Button>
        )}
        {file && folders.length > 0 && !asking && (
          <Button className="btn btn-soft" onClick={() => setAsking("folder")}>
            Put it in a folder
          </Button>
        )}
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

const FileButton = ({ file, onOpen }: { file: FileItem; onOpen: () => void }) => (
  <button type="button" className="fd-item" aria-label={`open ${file.name}`} data-file={file.id} onClick={onOpen}>
    <img src={iconUrl("memo")} alt="" />
    {file.name}
  </button>
);

const Paper = ({ icons }: { icons: IconName[] }) => (
  <div className="fd-paper" role="img" aria-label={icons.length ? `a picture with ${icons.map(words).join(", ")}` : "an empty page"} data-n={icons.length}>
    {icons.map((x, i) => (
      <img key={i} src={iconUrl(x)} alt="" />
    ))}
  </div>
);
