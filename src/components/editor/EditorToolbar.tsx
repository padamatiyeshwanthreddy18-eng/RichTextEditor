import React from 'react';
import { type Editor, useEditorState } from '@tiptap/react';
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  RemoveFormatting,
  Undo2,
} from 'lucide-react';

export interface EditorToolbarProps {
  editor: Editor | null;
  disabled: boolean;
  isLinkOpen: boolean;
  onToggleLink: () => void;
  toolbarLabel: string;
}

interface ToolbarButtonProps {
  label: string;
  tooltip: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({
  label,
  tooltip,
  active = false,
  disabled = false,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={label}
    aria-pressed={active}
    title={tooltip}
    className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 ${
      disabled
        ? 'cursor-not-allowed text-slate-300'
        : active
          ? 'cursor-pointer bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200'
          : 'cursor-pointer text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`}
  >
    {children}
  </button>
);

const ToolbarDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span aria-hidden="true" className={`mx-1 h-5 w-px bg-slate-200 shrink-0 ${className}`} />
);

const DEFAULT_TOOLBAR_STATE = {
  isBold: false,
  isItalic: false,
  isH1: false,
  isH2: false,
  isH3: false,
  isBulletList: false,
  isOrderedList: false,
  isBlockquote: false,
  isCode: false,
  isLink: false,
  canUndo: false,
  canRedo: false,
};

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  editor,
  disabled,
  isLinkOpen,
  onToggleLink,
  toolbarLabel,
}) => {
  const editorState = useEditorState({
    editor,
    selector: (ctx) => {
      const instance = ctx.editor;
      if (!instance) return DEFAULT_TOOLBAR_STATE;
      return {
        isBold: instance.isActive('bold'),
        isItalic: instance.isActive('italic'),
        isH1: instance.isActive('heading', { level: 1 }),
        isH2: instance.isActive('heading', { level: 2 }),
        isH3: instance.isActive('heading', { level: 3 }),
        isBulletList: instance.isActive('bulletList'),
        isOrderedList: instance.isActive('orderedList'),
        isBlockquote: instance.isActive('blockquote'),
        isCode: instance.isActive('code'),
        isLink: instance.isActive('link'),
        canUndo: instance.can().chain().undo().run(),
        canRedo: instance.can().chain().redo().run(),
      };
    },
  });

  const state = editorState ?? DEFAULT_TOOLBAR_STATE;
  const isReady = Boolean(editor) && !disabled;

  return (
    <div
      role="toolbar"
      aria-label={toolbarLabel}
      aria-disabled={disabled || undefined}
      className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-white px-3 py-2"
    >
      {/* Group 1: Text Style */}
      <div className="flex items-center gap-0.5" role="group" aria-label="Text style">
        <ToolbarButton
          label="Bold"
          tooltip="Bold (Ctrl+B)"
          active={state.isBold}
          disabled={!isReady}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Italic"
          tooltip="Italic (Ctrl+I)"
          active={state.isItalic}
          disabled={!isReady}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Heading 1"
          tooltip="Heading 1 (Ctrl+Alt+1)"
          active={state.isH1}
          disabled={!isReady}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Heading 2"
          tooltip="Heading 2 (Ctrl+Alt+2)"
          active={state.isH2}
          disabled={!isReady}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Heading 3"
          tooltip="Heading 3 (Ctrl+Alt+3)"
          active={state.isH3}
          disabled={!isReady}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>
      </div>

      <ToolbarDivider />

      {/* Group 2: Lists & Quote */}
      <div className="flex items-center gap-0.5" role="group" aria-label="Lists and quote">
        <ToolbarButton
          label="Bullet list"
          tooltip="Bullet list (Ctrl+Shift+8)"
          active={state.isBulletList}
          disabled={!isReady}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Ordered list"
          tooltip="Ordered list (Ctrl+Shift+7)"
          active={state.isOrderedList}
          disabled={!isReady}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Blockquote"
          tooltip="Blockquote (Ctrl+Shift+B)"
          active={state.isBlockquote}
          disabled={!isReady}
          onClick={() => {
            if (!editor) return;
            if (
              !editor.can().toggleBlockquote() &&
              (editor.isActive('bulletList') || editor.isActive('orderedList'))
            ) {
              editor.chain().focus().liftListItem('listItem').toggleBlockquote().run();
            } else {
              editor.chain().focus().toggleBlockquote().run();
            }
          }}
        >
          <Quote aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>
      </div>

      <ToolbarDivider className="hidden sm:inline-block" />

      {/* Group 3: Link & Code */}
      <div className="flex items-center gap-0.5" role="group" aria-label="Link and code">
        <ToolbarButton
          label="Inline code"
          tooltip="Inline code (Ctrl+E)"
          active={state.isCode}
          disabled={!isReady}
          onClick={() => editor?.chain().focus().toggleCode().run()}
        >
          <Code aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Insert or edit link"
          tooltip="Link (Ctrl+K)"
          active={state.isLink || isLinkOpen}
          disabled={!isReady}
          onClick={onToggleLink}
        >
          <Link2 aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Clear formatting"
          tooltip="Clear formatting"
          active={false}
          disabled={!isReady}
          onClick={() =>
            editor?.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          <RemoveFormatting aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>
      </div>

      <ToolbarDivider />

      {/* Group 4: Undo / Redo */}
      <div className="flex items-center gap-0.5" role="group" aria-label="History">
        <ToolbarButton
          label="Undo"
          tooltip="Undo (Ctrl+Z)"
          active={false}
          disabled={!isReady || !state.canUndo}
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2 aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Redo"
          tooltip="Redo (Ctrl+Y)"
          active={false}
          disabled={!isReady || !state.canRedo}
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2 aria-hidden="true" className="h-4 w-4" />
        </ToolbarButton>
      </div>
    </div>
  );
};
