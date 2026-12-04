'use client';
import { useRef, useState } from 'react';
import { useRole } from '@/store/session-store';
import { toast } from '@/store/ui-store';
import { cleanHtml, shrinkImage, useBlogs } from '../lib/blog-store';

/* Toolbar icons (fixed SVG). */
const svg = (p: string) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: p }} />;
const BI = {
  ul: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  ol: '<path d="M10 6h10M10 12h10M10 18h10M4 6h1v4M4 10h2M4 14h2l-2 3h2"/>',
  al: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  ac: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  ar: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  clr: '<path d="M4 7V5h16v2M9 19h6M12 5l-3 14"/><path d="M16 15l5 5M21 15l-5 5"/>',
  quote: '<path d="M7 7h4v6H5V9a2 2 0 0 1 2-2zM15 7h4v6h-6V9a2 2 0 0 1 2-2zM11 13c0 2-1 4-4 4M19 13c0 2-1 4-4 4"/>',
};

/** Rich text editor for a new blog. Calls onDone after publishing. */
export function BlogEditor({ onDone }: { onDone: () => void }) {
  const role = useRole();
  const add = useBlogs((s) => s.add);
  const page = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState('');
  const [cover, setCover] = useState<string | null>(null);

  // document.execCommand is old but still the simplest way to format a contenteditable box
  const exec = (cmd: string, val?: string) => {
    page.current?.focus();
    document.execCommand(cmd, false, val);
  };
  const Tool = ({ cmd, val, title: t, children }: { cmd: string; val?: string; title: string; children: React.ReactNode }) => (
    <button type="button" className="be-b" title={t} aria-label={t} onMouseDown={(e) => e.preventDefault()} onClick={() => exec(cmd, val)}>
      {children}
    </button>
  );
  const Sep = () => <span className="be-sep" />;

  const pickImage = async (f: File | undefined, use: (url: string) => void) => {
    if (!f) return;
    try {
      use(await shrinkImage(f));
    } catch {
      toast('Pick an image file.');
    }
  };

  const publish = () => {
    const ed = page.current;
    if (!ed) return;
    if (!title.trim() || (!ed.textContent?.trim() && !ed.querySelector('img'))) {
      toast('Add a title and some text first.');
      return;
    }
    if (add({ title: title.trim(), body: cleanHtml(ed.innerHTML), cover, by: role === 'candidate' ? 'Job seeker' : 'Recruiter' })) onDone();
  };

  return (
    <div className="be-card">
      <label className={cover ? 'be-cover has' : 'be-cover'}>
        <input type="file" accept="image/*" hidden onChange={(e) => (pickImage(e.target.files?.[0], setCover), (e.target.value = ''))} />
        <div className="be-cover-in">
          {cover ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt="" />
              <button
                type="button"
                className="be-rm"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCover(null);
                }}
              >
                Remove
              </button>
            </>
          ) : (
            <>
              {svg(BI.img)}
              <span>Add a cover photo</span>
              <small>JPG or PNG</small>
            </>
          )}
        </div>
      </label>
      <input className="be-title" placeholder="Blog title" aria-label="Blog title" autoComplete="off" value={title} onChange={(e) => setTitle(e.target.value)} />
      <div className="be-ed">
        <div className="be-bar">
          <select
            className="be-sel"
            title="Text style"
            aria-label="Text style"
            defaultValue=""
            onChange={(e) => {
              exec('formatBlock', e.target.value);
              e.target.selectedIndex = 0;
            }}
          >
            <option value="">Paragraph</option>
            <option value="P">Normal text</option>
            <option value="H1">Heading 1</option>
            <option value="H2">Heading 2</option>
            <option value="H3">Heading 3</option>
          </select>
          <Sep />
          <Tool cmd="bold" title="Bold (Ctrl+B)">
            <b>B</b>
          </Tool>
          <Tool cmd="italic" title="Italic (Ctrl+I)">
            <i style={{ fontFamily: 'serif' }}>I</i>
          </Tool>
          <Tool cmd="underline" title="Underline (Ctrl+U)">
            <u>U</u>
          </Tool>
          <Tool cmd="strikeThrough" title="Strikethrough">
            <s>S</s>
          </Tool>
          <label className="be-b be-col" title="Text color">
            <span>A</span>
            <input type="color" defaultValue="#c0392b" aria-label="Text color" onChange={(e) => exec('foreColor', e.target.value)} />
          </label>
          <Sep />
          <Tool cmd="insertUnorderedList" title="Bullet list">
            {svg(BI.ul)}
          </Tool>
          <Tool cmd="insertOrderedList" title="Numbered list">
            {svg(BI.ol)}
          </Tool>
          <Tool cmd="formatBlock" val="BLOCKQUOTE" title="Quote">
            {svg(BI.quote)}
          </Tool>
          <Sep />
          <Tool cmd="justifyLeft" title="Align left">
            {svg(BI.al)}
          </Tool>
          <Tool cmd="justifyCenter" title="Center">
            {svg(BI.ac)}
          </Tool>
          <Tool cmd="justifyRight" title="Align right">
            {svg(BI.ar)}
          </Tool>
          <Sep />
          <button
            type="button"
            className="be-b"
            title="Insert link"
            aria-label="Insert link"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const u = prompt('Link address (https://...)');
              if (u && /^https?:\/\//i.test(u)) exec('createLink', u);
            }}
          >
            {svg(BI.link)}
          </button>
          <label className="be-b" title="Insert photo">
            <span style={{ display: 'inline-flex' }}>{svg(BI.img)}</span>
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                pickImage(e.target.files?.[0], (u) => exec('insertHTML', `<img src="${u}" style="max-width:100%;border-radius:10px;margin:8px 0">`));
                e.target.value = '';
              }}
            />
          </label>
          <Sep />
          <Tool cmd="undo" title="Undo (Ctrl+Z)">
            {svg(BI.undo)}
          </Tool>
          <Tool cmd="redo" title="Redo (Ctrl+Y)">
            {svg(BI.redo)}
          </Tool>
          <Tool cmd="removeFormat" title="Clear formatting">
            {svg(BI.clr)}
          </Tool>
        </div>
        <div ref={page} className="be-page" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Blog text" data-ph="Start writing your blog. Select any text and use the toolbar to format it." />
      </div>
      <div className="be-foot">
        <span>Posting as {role === 'candidate' ? 'Job seeker' : 'Recruiter'}</span>
        <button className="btn clay" onClick={publish}>
          Publish blog
        </button>
      </div>
    </div>
  );
}
