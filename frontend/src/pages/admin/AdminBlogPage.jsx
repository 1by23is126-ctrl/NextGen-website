import { useEffect, useState } from "react";
import { Plus, Trash2, Edit3, X, Layers } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError, resolveMediaUrl } from "@/lib/api";
import {
  ADMIN_BTN_DANGER,
  ADMIN_BTN_GOLD,
  ADMIN_BTN_OUTLINE,
  ADMIN_INPUT,
  ADMIN_LABEL,
  ADMIN_PLAYFAIR,
  ADMIN_SURFACE,
  AdminPageHeader,
  ConfirmModal,
  MediaPickerModal,
} from "@/components/admin/AdminUI";

const EMPTY = {
  title: "",
  slug: "",
  excerpt: "",
  cover_image: "",
  content: "",
  category: "Practice",
  read_time: 5,
  author: "NextGen Studio",
  published: true,
};

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function AdminBlogPage() {
  const [posts, setPosts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPosts = async () => {
    try {
      const { data } = await api.get("/admin/blog").catch(() => api.get("/blog"));
      setPosts(data);
    } catch {
      toast.error("Could not load journal articles");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const openNew = () => {
    setEditing("new");
    setSlugTouched(false);
    setForm(EMPTY);
  };

  const openEdit = (post) => {
    setEditing(post.id);
    setSlugTouched(true);
    setForm({ ...EMPTY, ...post });
  };

  const close = () => {
    setEditing(null);
    setSlugTouched(false);
    setForm(EMPTY);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing === "new") {
        const { data } = await api.post("/blog", form);
        setPosts((p) => [data, ...p]);
        toast.success("Article published");
      } else {
        const { data } = await api.put(`/blog/${editing}`, form);
        setPosts((p) => p.map((x) => (x.id === editing ? data : x)));
        toast.success("Article updated");
      }
      close();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Could not save article");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/blog/${deleteTarget.id}`);
      setPosts((p) => p.filter((x) => x.id !== deleteTarget.id));
      toast.success("Article deleted");
      setDeleteTarget(null);
    } catch {
      toast.error("Could not delete article");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="p-6 md:p-8 lg:p-10" data-testid="admin-blog-page">
      <AdminPageHeader
        eyebrow="Editorial Journal"
        title="Journal Articles"
        subtitle="Author and publish architectural essays connected to your studio Media Library."
        actions={
          <button
            type="button"
            onClick={openNew}
            data-testid="admin-blog-new"
            className={ADMIN_BTN_GOLD}
          >
            <Plus size={14} />
            <span>New Article</span>
          </button>
        }
      />

      {editing && (
        <form
          onSubmit={save}
          className={`${ADMIN_SURFACE} p-6 lg:p-8 mb-8`}
          data-testid="admin-blog-form"
        >
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#26231F]">
            <h2 style={ADMIN_PLAYFAIR} className="text-2xl text-[#F5F2EB]">
              {editing === "new" ? "New Article" : "Edit Article"}
            </h2>
            <button type="button" onClick={close} aria-label="Close article editor" className="text-[#A89F91] hover:text-[#F5F2EB]">
              <X size={18} />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="blog-form-title" className={ADMIN_LABEL}>Title</label>
              <input
                id="blog-form-title"
                required
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((f) => ({
                    ...f,
                    title,
                    slug: !slugTouched && editing === "new" ? slugify(title) : f.slug,
                  }));
                }}
                className={ADMIN_INPUT}
                data-testid="blog-form-title"
              />
            </div>
            <div>
              <label htmlFor="blog-form-slug" className={ADMIN_LABEL}>Slug</label>
              <input
                id="blog-form-slug"
                required
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm({ ...form, slug: e.target.value });
                }}
                className={ADMIN_INPUT}
                data-testid="blog-form-slug"
              />
            </div>
            <div>
              <label htmlFor="blog-form-category" className={ADMIN_LABEL}>Category</label>
              <input
                id="blog-form-category"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={ADMIN_INPUT}
              />
            </div>
            <div>
              <label htmlFor="blog-form-readtime" className={ADMIN_LABEL}>Read Time (min)</label>
              <input
                id="blog-form-readtime"
                type="number"
                min={1}
                required
                value={form.read_time}
                onChange={(e) => setForm({ ...form, read_time: Number(e.target.value) })}
                className={ADMIN_INPUT}
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="blog-form-cover" className={ADMIN_LABEL}>Cover Image</label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="blog-form-cover"
                  required
                  value={form.cover_image}
                  onChange={(e) => setForm({ ...form, cover_image: e.target.value })}
                  placeholder="/api/media/... or https://..."
                  className={ADMIN_INPUT}
                />
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className={`${ADMIN_BTN_OUTLINE} shrink-0`}
                >
                  <Layers size={13} />
                  <span>Media Library</span>
                </button>
              </div>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="blog-form-excerpt" className={ADMIN_LABEL}>Excerpt</label>
              <textarea
                id="blog-form-excerpt"
                required
                rows={2}
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                className={ADMIN_INPUT}
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="blog-form-content" className={ADMIN_LABEL}>
                Content (separate paragraphs with a blank line)
              </label>
              <textarea
                id="blog-form-content"
                required
                rows={10}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className={ADMIN_INPUT}
                data-testid="blog-form-content"
              />
            </div>
            <div className="md:col-span-2 flex items-center gap-3">
              <input
                id="blog-form-published"
                type="checkbox"
                checked={!!form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="h-4 w-4 accent-[#C8A46A]"
              />
              <label htmlFor="blog-form-published" className="text-xs uppercase tracking-[0.18em] text-[#F5F2EB] cursor-pointer">
                Published on live journal
              </label>
            </div>
          </div>

          <div className="flex items-center gap-4 mt-8 pt-6 border-t border-[#26231F]">
            <button type="submit" data-testid="blog-form-save" className={ADMIN_BTN_GOLD}>
              Save Article
            </button>
            <button type="button" onClick={close} className={ADMIN_BTN_OUTLINE}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className={`${ADMIN_SURFACE} divide-y divide-[#26231F]`}>
        {loading ? (
          <p className="py-12 text-center text-sm text-[#A89F91]">Loading journal articles…</p>
        ) : posts.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#A89F91]">No articles yet.</p>
        ) : (
          posts.map((p) => (
            <div
              key={p.id}
              className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center hover:bg-[#1B1916]/50 transition-colors"
              data-testid={`blog-row-${p.id}`}
            >
              <div className="md:col-span-1">
                <div className="w-16 h-12 bg-[#0C0B0A] overflow-hidden rounded-[2px] border border-[#2E2A24]">
                  <img
                    src={resolveMediaUrl(p.cover_image)}
                    alt={p.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="md:col-span-5">
                <div style={ADMIN_PLAYFAIR} className="text-xl text-[#F5F2EB]">{p.title}</div>
                <div className="text-xs text-[#6E6559] mt-1">
                  /{p.slug}{" "}
                  {!p.published && (
                    <span className="ml-2 text-[#E4C991] uppercase font-semibold">Draft</span>
                  )}
                </div>
              </div>
              <div className="md:col-span-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A46A]">
                {p.category}
              </div>
              <div className="md:col-span-2 text-xs text-[#A89F91]">
                {new Date(p.created_at).toLocaleDateString("en-IN")}
              </div>
              <div className="md:col-span-2 md:text-right flex items-center md:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  aria-label={`Edit ${p.title}`}
                  data-testid={`blog-edit-${p.id}`}
                  className={ADMIN_BTN_OUTLINE}
                >
                  <Edit3 size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(p)}
                  aria-label={`Delete ${p.title}`}
                  data-testid={`blog-delete-${p.id}`}
                  className={ADMIN_BTN_DANGER}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <MediaPickerModal
        open={pickerOpen}
        multiple={false}
        onClose={() => setPickerOpen(false)}
        onSelect={(assets) => {
          if (assets[0]) {
            setForm((f) => ({ ...f, cover_image: assets[0].url }));
          }
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete article "${deleteTarget?.title}"?`}
        message="This removes the journal article permanently."
        confirmLabel="Delete Article"
        danger
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
