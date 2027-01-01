"use client";

import { useId, useState } from "react";
import { Check, Copy, Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { joinFiles, type LabFile } from "@/lib/lab-paste";

/** The files for the chat version of a lab: read them here, copy them to paste, or download them to attach. */
export function LabFiles({ files, later = [] }: { files: LabFile[]; later?: LabFile[] }) {
  const [copied, setCopied] = useState("");

  async function copy(what: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied((c) => (c === what ? "" : c)), 2000);
  }

  const all = `all ${files.length} files`;
  const row = (f: LabFile) => <FileRow key={f.name} file={f} copied={copied === f.name} copy={() => copy(f.name, f.text)} />;
  return (
    <div className="lab-files">
      {files.length > 1 && (
        <Button variant="lab" onClick={() => copy(all, joinFiles(files))}>
          {copied === all ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied === all ? "Copied" : `Copy ${all}`}
        </Button>
      )}
      <ul>{files.map(row)}</ul>
      {later.length > 0 && (
        <>
          <p>For a later step, so don&apos;t paste {later.length > 1 ? "these" : "this one"} yet:</p>
          <ul>{later.map(row)}</ul>
        </>
      )}
      <span role="status" className="sr-only">
        {copied && `Copied ${copied}`}
      </span>
    </div>
  );
}

function FileRow({ file, copied, copy }: { file: LabFile; copied: boolean; copy: () => void }) {
  const [open, setOpen] = useState(false);
  const id = useId();

  function download() {
    const url = URL.createObjectURL(new Blob([file.text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return (
    <li>
      <div className="lab-file">
        <span className="lab-file-n">{file.name}</span>
        <span className="lab-file-b">
          <Button variant="quiet" size="sm" aria-expanded={open} aria-controls={id} aria-label={`Read ${file.name}`} onClick={() => setOpen(!open)}>
            <FileText aria-hidden /> Read
          </Button>
          <Button variant="quiet" size="sm" aria-label={`Copy ${file.name}`} onClick={copy}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />} Copy
          </Button>
          <Button variant="quiet" size="sm" aria-label={`Download ${file.name}`} onClick={download}>
            <Download aria-hidden /> Download
          </Button>
        </span>
      </div>
      <pre id={id} hidden={!open}>
        {file.text.trim()}
      </pre>
    </li>
  );
}
