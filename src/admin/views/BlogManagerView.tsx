import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  FilePenLine,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ALLOWED_BLOG_CATEGORIES,
  TOOL_ROUTE_OPTIONS,
  slugifyTitle,
  validateBlogPostSeo,
  type CmsFaqItem,
} from '../../../server/seoValidation';
import { createPost, deletePost, fetchPosts, updatePost } from '../api';
import { SafeMarkdownPreview } from '../components/SafeMarkdownPreview';
import type { AdminPostItem, PostsListResponse } from '../types';

type StatusFilter = 'all' | 'published' | 'draft';
type EditorTab = 'write' | 'preview';

interface EditorDraft {
  id?: string;
  title: string;
  slug: string;
  slugManuallyEdited: boolean;
  category: string;
  excerpt: string;
  metaDescription: string;
  content: string;
  faq: CmsFaqItem[];
  relatedToolPath: string;
  relatedToolName: string;
  status: 'draft' | 'published';
  source: 'database' | 'static-bundle';
  publishedAt: string | null;
  modifiedAt: string | null;
}

function createBlankDraft(): EditorDraft {
  return {
    title: '',
    slug: '',
    slugManuallyEdited: false,
    category: ALLOWED_BLOG_CATEGORIES[0],
    excerpt: '',
    metaDescription: '',
    content: '',
    faq: [],
    relatedToolPath: TOOL_ROUTE_OPTIONS[0].path,
    relatedToolName: TOOL_ROUTE_OPTIONS[0].name,
    status: 'draft',
    source: 'database',
    publishedAt: null,
    modifiedAt: null,
  };
}

function postToDraft(post: AdminPostItem): EditorDraft {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    slugManuallyEdited: true,
    category: post.category,
    excerpt: post.excerpt,
    metaDescription: post.meta_description,
    content: post.content,
    faq: Array.isArray(post.faq) ? post.faq.map((f) => ({ ...f })) : [],
    relatedToolPath: post.related_tool_path || TOOL_ROUTE_OPTIONS[0].path,
    relatedToolName: post.related_tool_name || TOOL_ROUTE_OPTIONS[0].name,
    status: post.status,
    source: post.source,
    publishedAt: post.published_at,
    modifiedAt: post.modified_at,
  };
}

function formatDate(iso: string | null): string {
  if (!iso) return 'Unpublished';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function BlogManagerView() {
  const [data, setData] = useState<PostsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [editor, setEditor] = useState<EditorDraft | null>(null);
  const [editorTab, setEditorTab] = useState<EditorTab>('write');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [confirmDelete, setConfirmDelete] = useState<AdminPostItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);

  const loadPosts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPosts();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load blog posts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPosts();
  }, []);

  const filteredPosts = useMemo(() => {
    const list = data?.posts || [];
    const q = query.trim().toLowerCase();
    return list.filter((post) => {
      if (statusFilter !== 'all' && post.status !== statusFilter) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q)
      );
    });
  }, [data, query, statusFilter]);

  const counts = useMemo(() => {
    const list = data?.posts || [];
    const published = list.filter((p) => p.status === 'published').length;
    const draft = list.filter((p) => p.status === 'draft').length;
    return { all: list.length, published, draft };
  }, [data]);

  const validation = useMemo(() => {
    if (!editor) return null;
    const existing = (data?.posts || []).map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
    }));
    return validateBlogPostSeo(
      {
        id: editor.id,
        title: editor.title,
        slug: editor.slug,
        category: editor.category,
        excerpt: editor.excerpt,
        metaDescription: editor.metaDescription,
        content: editor.content,
        faq: editor.faq,
        relatedToolPath: editor.relatedToolPath,
        relatedToolName: editor.relatedToolName,
      },
      existing
    );
  }, [editor, data]);

  const insertSnippet = (before: string, after = '', placeholder = '') => {
    const el = contentTextareaRef.current;
    if (!editor) return;
    if (!el) {
      setEditor({ ...editor, content: `${editor.content}${before}${placeholder}${after}` });
      return;
    }
    const start = el.selectionStart ?? editor.content.length;
    const end = el.selectionEnd ?? editor.content.length;
    const selected = editor.content.slice(start, end) || placeholder;
    const nextContent =
      editor.content.slice(0, start) + before + selected + after + editor.content.slice(end);
    setEditor({ ...editor, content: nextContent });
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleSave = async (targetStatus: 'draft' | 'published') => {
    if (!editor) return;
    setFeedback(null);

    if (editor.source === 'static-bundle') {
      setFeedback({
        type: 'error',
        message:
          'Built-in baseline posts are read-only here to protect existing URLs and dates.',
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: editor.title,
        slug: editor.slug,
        category: editor.category,
        excerpt: editor.excerpt,
        metaDescription: editor.metaDescription,
        content: editor.content,
        faq: editor.faq,
        relatedToolPath: editor.relatedToolPath,
        relatedToolName: editor.relatedToolName,
        status: targetStatus,
      };

      const res = editor.id
        ? await updatePost(editor.id, payload)
        : await createPost(payload);

      if (res.post) {
        setEditor(postToDraft(res.post));
      }
      await loadPosts();

      const deploySuffix = res.deploy?.message ? ` ${res.deploy.message}` : '';
      setFeedback({
        type: 'success',
        message:
          targetStatus === 'published'
            ? `Post published.${deploySuffix}`
            : `Draft saved.${deploySuffix}`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save post.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await deletePost(confirmDelete.id);
      if (editor?.id === confirmDelete.id) {
        setEditor(null);
      }
      await loadPosts();
      const deploySuffix = res.deploy?.message ? ` ${res.deploy.message}` : '';
      setFeedback({
        type: 'success',
        message: `Deleted "${confirmDelete.title}".${deploySuffix}`,
      });
      setConfirmDelete(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete post.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickTogglePublish = async (post: AdminPostItem) => {
    if (post.source !== 'database') return;
    setFeedback(null);
    try {
      const nextStatus = post.status === 'published' ? 'draft' : 'published';
      const res = await updatePost(post.id, {
        title: post.title,
        slug: post.slug,
        category: post.category,
        excerpt: post.excerpt,
        metaDescription: post.meta_description,
        content: post.content,
        faq: post.faq,
        relatedToolPath: post.related_tool_path,
        relatedToolName: post.related_tool_name,
        status: nextStatus,
      });
      await loadPosts();
      const deploySuffix = res.deploy?.message ? ` ${res.deploy.message}` : '';
      setFeedback({
        type: 'success',
        message:
          nextStatus === 'published'
            ? `Published "${post.title}".${deploySuffix}`
            : `Moved "${post.title}" back to draft.${deploySuffix}`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update post status.',
      });
    }
  };

  const storageAvailable = data?.databaseConfigured ?? true;

  // ==================== EDITOR VIEW ====================
  if (editor) {
    const isReadOnly = editor.source === 'static-bundle';
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setEditor(null);
                setFeedback(null);
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E6E4DF] bg-white text-xs font-medium text-[#1F2421] hover:bg-[#F4F2EC] inline-flex items-center gap-1.5 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              All posts
            </button>
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight text-[#1F2421] truncate">
                {editor.id ? (isReadOnly ? 'Inspect baseline post' : 'Edit post') : 'New blog post'}
              </h1>
              <p className="text-xs text-[#5C635F]">
                Author: <span className="font-medium text-[#1F2421]">Anjan Kumar</span> · Status:{' '}
                <span className="font-medium capitalize text-[#1F2421]">{editor.status}</span>
                {editor.publishedAt && ` · Published ${formatDate(editor.publishedAt)}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isReadOnly && (
              <>
                <button
                  type="button"
                  disabled={saving || !storageAvailable}
                  onClick={() => void handleSave('draft')}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-[#E6E4DF] bg-white text-xs font-semibold text-[#1F2421] hover:bg-[#F4F2EC] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editor.status === 'published' ? 'Unpublish to Draft' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  disabled={saving || !storageAvailable || !validation?.canPublish}
                  onClick={() => void handleSave('published')}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2D6A4F] text-white text-xs font-semibold hover:bg-[#23533D] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editor.status === 'published' ? 'Update Published Post' : 'Publish Post'}
                </button>
              </>
            )}
          </div>
        </div>

        {isReadOnly && (
          <div className="rounded-xl bg-[#F4F2EC] border border-[#E6E4DF] px-4 py-3 text-xs text-[#5C635F] leading-relaxed">
            Built-in baseline articles remain read-only here to preserve canonical URLs and original publication dates.
          </div>
        )}

        {!storageAvailable && !isReadOnly && (
          <div
            role="alert"
            className="rounded-xl bg-[#FDF2EA] border border-[#D96B27]/25 px-4 py-3 text-xs text-[#9A4212]"
          >
            Content storage is currently unavailable.
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-xs font-medium border ${
              feedback.type === 'success'
                ? 'bg-[#ECF5F0] border-[#2D6A4F]/25 text-[#2D6A4F]'
                : 'bg-[#FDF2EA] border-[#D96B27]/30 text-[#9A4212]'
            }`}
          >
            {feedback.message}
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 8 columns: Editor fields */}
          <div className="xl:col-span-8 space-y-5">
            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-5 space-y-4">
              <div>
                <label htmlFor="post-title" className="block text-xs font-medium text-[#5C635F] mb-1.5">
                  Article Title (Single H1)
                </label>
                <input
                  id="post-title"
                  type="text"
                  disabled={isReadOnly}
                  value={editor.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setEditor({
                      ...editor,
                      title: nextTitle,
                      slug: editor.slugManuallyEdited ? editor.slug : slugifyTitle(nextTitle),
                    });
                  }}
                  placeholder="How to Split Large PDF Files Without Losing Formatting"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-sm text-[#1F2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/30 focus:border-[#2D6A4F] disabled:opacity-70"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="post-slug" className="block text-xs font-medium text-[#5C635F] mb-1.5">
                    URL Slug
                  </label>
                  <input
                    id="post-slug"
                    type="text"
                    disabled={isReadOnly || Boolean(editor.id)}
                    value={editor.slug}
                    onChange={(e) =>
                      setEditor({
                        ...editor,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                        slugManuallyEdited: true,
                      })
                    }
                    placeholder="how-to-split-large-pdf-files"
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-xs font-mono text-[#1F2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/30 focus:border-[#2D6A4F] disabled:opacity-70"
                  />
                  <p className="mt-1 text-[11px] text-[#5C635F] truncate">
                    https://www.ajnpdf.com/blog/{editor.slug || 'your-slug'}
                  </p>
                </div>

                <div>
                  <label htmlFor="post-category" className="block text-xs font-medium text-[#5C635F] mb-1.5">
                    Category
                  </label>
                  <select
                    id="post-category"
                    disabled={isReadOnly}
                    value={editor.category}
                    onChange={(e) => setEditor({ ...editor, category: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-sm text-[#1F2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/30 focus:border-[#2D6A4F] disabled:opacity-70"
                  >
                    {ALLOWED_BLOG_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="post-tool" className="block text-xs font-medium text-[#5C635F] mb-1.5">
                    Related PDF Tool CTA
                  </label>
                  <select
                    id="post-tool"
                    disabled={isReadOnly}
                    value={editor.relatedToolPath}
                    onChange={(e) => {
                      const found = TOOL_ROUTE_OPTIONS.find((t) => t.path === e.target.value);
                      setEditor({
                        ...editor,
                        relatedToolPath: e.target.value,
                        relatedToolName: found?.name || 'Compress PDF',
                      });
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-sm text-[#1F2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/30 focus:border-[#2D6A4F] disabled:opacity-70"
                  >
                    {TOOL_ROUTE_OPTIONS.map((tool) => (
                      <option key={tool.path} value={tool.path}>
                        {tool.name} ({tool.path})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="post-excerpt" className="block text-xs font-medium text-[#5C635F] mb-1.5">
                    Short Excerpt (Blog Card Summary)
                  </label>
                  <input
                    id="post-excerpt"
                    type="text"
                    disabled={isReadOnly}
                    value={editor.excerpt}
                    onChange={(e) => setEditor({ ...editor, excerpt: e.target.value })}
                    placeholder="Optional short summary (falls back to meta description)."
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-sm text-[#1F2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/30 focus:border-[#2D6A4F] disabled:opacity-70"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="post-meta" className="text-xs font-medium text-[#5C635F]">
                    Meta Description (120–160 characters target)
                  </label>
                  <span
                    className={`text-[11px] tabular-nums font-medium ${
                      editor.metaDescription.length > 160
                        ? 'text-[#9A4212]'
                        : editor.metaDescription.length >= 120
                          ? 'text-[#2D6A4F]'
                          : 'text-[#5C635F]'
                    }`}
                  >
                    {editor.metaDescription.length} chars
                  </span>
                </div>
                <textarea
                  id="post-meta"
                  rows={2}
                  disabled={isReadOnly}
                  value={editor.metaDescription}
                  onChange={(e) => setEditor({ ...editor, metaDescription: e.target.value })}
                  placeholder="Practical step-by-step guide explaining how to handle PDF workflows directly in your browser..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-sm text-[#1F2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/30 focus:border-[#2D6A4F] disabled:opacity-70"
                />
              </div>
            </section>

            {/* Markdown Editor + Safe Preview */}
            <section className="bg-white border border-[#E6E4DF] rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E6E4DF] flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F6]">
                <div className="inline-flex rounded-lg border border-[#E6E4DF] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setEditorTab('write')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      editorTab === 'write'
                        ? 'bg-[#ECF5F0] text-[#2D6A4F] font-semibold'
                        : 'text-[#5C635F] hover:text-[#1F2421]'
                    }`}
                  >
                    <FilePenLine className="w-3.5 h-3.5" aria-hidden="true" />
                    Markdown
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('preview')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      editorTab === 'preview'
                        ? 'bg-[#ECF5F0] text-[#2D6A4F] font-semibold'
                        : 'text-[#5C635F] hover:text-[#1F2421]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    Preview
                  </button>
                </div>

                {editorTab === 'write' && !isReadOnly && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => insertSnippet('\n## ', '\n', 'Section Heading')}
                      className="px-2.5 py-1 rounded-lg border border-[#E6E4DF] bg-white text-xs font-medium text-[#1F2421] hover:bg-[#F4F2EC]"
                    >
                      H2
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('\n### ', '\n', 'Subsection')}
                      className="px-2.5 py-1 rounded-lg border border-[#E6E4DF] bg-white text-xs font-medium text-[#1F2421] hover:bg-[#F4F2EC]"
                    >
                      H3
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('**', '**', 'important term')}
                      className="px-2.5 py-1 rounded-lg border border-[#E6E4DF] bg-white text-xs font-semibold text-[#1F2421] hover:bg-[#F4F2EC]"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('\n- ', '', 'Key point')}
                      className="px-2.5 py-1 rounded-lg border border-[#E6E4DF] bg-white text-xs font-medium text-[#1F2421] hover:bg-[#F4F2EC]"
                    >
                      List
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertSnippet(
                          `[${editor.relatedToolName}](`,
                          ')',
                          editor.relatedToolPath
                        )
                      }
                      className="px-2.5 py-1 rounded-lg border border-[#E6E4DF] bg-white text-xs font-medium text-[#2D6A4F] hover:bg-[#ECF5F0]"
                    >
                      + Tool Link
                    </button>
                  </div>
                )}
              </div>

              {editorTab === 'write' ? (
                <div className="p-4">
                  <textarea
                    ref={contentTextareaRef}
                    rows={16}
                    disabled={isReadOnly}
                    value={editor.content}
                    onChange={(e) => setEditor({ ...editor, content: e.target.value })}
                    placeholder={
                      '## Why this workflow matters\n\nWrite clear, practical instructions using ## H2 and ### H3 headings. Link to relevant AJN PDF tools such as [Compress PDF](/compress-pdf) where helpful.'
                    }
                    className="w-full p-3 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-sm font-mono leading-relaxed text-[#1F2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/30 focus:border-[#2D6A4F] disabled:opacity-75"
                  />
                </div>
              ) : (
                <div className="p-6 max-h-[540px] overflow-y-auto">
                  <SafeMarkdownPreview
                    title={editor.title}
                    content={editor.content}
                    faq={editor.faq.filter((f) => f.question.trim() && f.answer.trim())}
                  />
                </div>
              )}
            </section>

            {/* FAQ Editor */}
            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#1F2421]">FAQ Items</h2>
                  <p className="text-xs text-[#5C635F]">
                    Rendered visibly in the article HTML and exported as FAQPage structured data.
                  </p>
                </div>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditor({
                        ...editor,
                        faq: [...editor.faq, { question: '', answer: '' }],
                      })
                    }
                    className="min-h-[34px] px-3 py-1.5 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-xs font-medium text-[#1F2421] hover:bg-[#ECF5F0] hover:text-[#2D6A4F] inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add FAQ
                  </button>
                )}
              </div>

              {editor.faq.length === 0 ? (
                <p className="text-xs text-[#5C635F] py-2">
                  No FAQ entries yet. Adding 2–5 specific reader questions improves clarity.
                </p>
              ) : (
                <div className="space-y-3">
                  {editor.faq.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C635F]">
                          Question {idx + 1}
                        </span>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditor({
                                ...editor,
                                faq: editor.faq.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-xs font-medium text-[#9A4212] hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={item.question}
                        onChange={(e) => {
                          const next = [...editor.faq];
                          next[idx] = { ...next[idx], question: e.target.value };
                          setEditor({ ...editor, faq: next });
                        }}
                        placeholder="Question readers commonly ask..."
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E6E4DF] bg-white text-sm text-[#1F2421] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/30"
                      />
                      <textarea
                        rows={2}
                        disabled={isReadOnly}
                        value={item.answer}
                        onChange={(e) => {
                          const next = [...editor.faq];
                          next[idx] = { ...next[idx], answer: e.target.value };
                          setEditor({ ...editor, faq: next });
                        }}
                        placeholder="Direct, accurate answer..."
                        className="w-full px-3 py-1.5 rounded-lg border border-[#E6E4DF] bg-white text-sm text-[#1F2421] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/30"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right 4 columns: Live SEO & Quality Checklist */}
          <aside className="xl:col-span-4 space-y-4 xl:sticky xl:top-24">
            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E6E4DF]">
                <div>
                  <h2 className="text-sm font-semibold text-[#1F2421]">SEO &amp; Quality Checklist</h2>
                  <p className="text-xs text-[#5C635F] tabular-nums">
                    {validation?.wordCount.toLocaleString() || 0} words · {validation?.passedCount || 0}/
                    {validation?.totalChecks || 15} passed
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    validation?.canPublish ? 'text-[#2D6A4F]' : 'text-[#9A4212]'
                  }`}
                >
                  {validation?.canPublish ? 'Publish ready' : 'Fix errors'}
                </span>
              </div>

              <ul className="mt-3 space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {validation?.checks.map((check) => (
                  <li key={check.id} className="flex items-start gap-2.5 text-xs">
                    {check.severity === 'pass' ? (
                      <CheckCircle2
                        className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : check.severity === 'warning' ? (
                      <AlertTriangle
                        className="w-4 h-4 text-[#D96B27] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="w-4 h-4 text-[#9A4212] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium text-[#1F2421]">{check.label}</p>
                      <p className="text-[#5C635F] leading-snug">{check.message}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </div>
    );
  }

  // ==================== LIST VIEW ====================
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1F2421]">Blog Manager</h1>
          <p className="text-sm text-[#5C635F] mt-0.5">
            Create, validate, and publish AJN PDF guides authored by Anjan Kumar.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadPosts()}
            disabled={loading}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-[#E6E4DF] bg-white text-xs font-medium text-[#1F2421] hover:bg-[#F4F2EC] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setEditor(createBlankDraft());
              setEditorTab('write');
              setFeedback(null);
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2D6A4F] text-white text-xs font-semibold hover:bg-[#23533D] inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Post
          </button>
        </div>
      </div>

      {data && !data.databaseConfigured && (
        <div className="rounded-xl bg-[#FDF2EA] border border-[#D96B27]/25 px-4 py-3 text-xs text-[#9A4212]">
          Content storage is currently unavailable. Showing built-in baseline articles only.
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl bg-[#FDF2EA] border border-[#D96B27]/30 px-4 py-3 text-sm text-[#9A4212]">
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-xs font-medium border ${
            feedback.type === 'success'
              ? 'bg-[#ECF5F0] border-[#2D6A4F]/25 text-[#2D6A4F]'
              : 'bg-[#FDF2EA] border-[#D96B27]/30 text-[#9A4212]'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Search & Status Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#5C635F] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, slug, or category..."
            className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-xl border border-[#E6E4DF] bg-white text-sm text-[#1F2421] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/30 focus:border-[#2D6A4F]"
          />
        </div>

        <div className="inline-flex rounded-xl border border-[#E6E4DF] bg-white p-1 self-start">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'published', label: `Published (${counts.published})` },
              { id: 'draft', label: `Drafts (${counts.draft})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                statusFilter === item.id
                  ? 'bg-[#ECF5F0] text-[#2D6A4F] font-semibold'
                  : 'text-[#5C635F] hover:text-[#1F2421]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Posts Table */}
      <div className="bg-white border border-[#E6E4DF] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E6E4DF] bg-[#FAF9F6] text-left text-xs font-medium text-[#5C635F]">
                <th className="py-3 px-4">Article</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Words</th>
                <th className="py-3 px-4">Published</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFEA]">
              {loading && !data ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#5C635F]">
                    Loading articles...
                  </td>
                </tr>
              ) : filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#5C635F]">
                    No posts match the current filter.
                  </td>
                </tr>
              ) : (
                filteredPosts.map((post) => (
                  <tr key={`${post.source}-${post.id}`} className="hover:bg-[#FAF9F6]/70">
                    <td className="py-3.5 px-4 max-w-sm">
                      <p className="font-medium text-[#1F2421] truncate">{post.title}</p>
                      <p className="text-xs font-mono text-[#5C635F] truncate mt-0.5">
                        /blog/{post.slug}
                        {post.source === 'static-bundle' ? ' · baseline' : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5C635F] whitespace-nowrap">
                      {post.category}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          post.status === 'published' ? 'text-[#2D6A4F]' : 'text-[#6B5CA5]'
                        }`}
                      >
                        {post.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-xs font-medium text-[#1F2421]">
                      {post.wordCount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5C635F] whitespace-nowrap tabular-nums">
                      {formatDate(post.published_at)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditor(postToDraft(post));
                            setEditorTab('write');
                            setFeedback(null);
                          }}
                          className="text-xs font-medium text-[#2D6A4F] hover:underline"
                        >
                          {post.source === 'database' ? 'Edit' : 'Inspect'}
                        </button>
                        {post.status === 'published' && (
                          <a
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${post.title}`}
                            className="text-[#5C635F] hover:text-[#1F2421]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                        {post.source === 'database' && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleQuickTogglePublish(post)}
                              className="text-xs font-medium text-[#5C635F] hover:text-[#1F2421]"
                            >
                              {post.status === 'published' ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(post)}
                              aria-label={`Delete ${post.title}`}
                              className="text-[#9A4212] hover:opacity-80"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-post-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2421]/40 px-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E6E4DF] p-6 space-y-4">
            <h2 id="delete-post-heading" className="text-base font-semibold text-[#1F2421]">
              Delete blog post?
            </h2>
            <p className="text-sm text-[#5C635F] leading-relaxed">
              This permanently removes <span className="font-medium text-[#1F2421]">{confirmDelete.title}</span>{' '}
              (<code className="font-mono text-xs">/blog/{confirmDelete.slug}</code>).
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(null)}
                className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[#E6E4DF] text-xs font-medium text-[#1F2421] hover:bg-[#F4F2EC]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDeleteConfirmed()}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#9A4212] text-white text-xs font-semibold hover:bg-[#7E340E] disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
