import { useEffect, useState } from "react";
import { Plus, Trash2, Edit3, X } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";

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

  const fetchPosts = async () => {
    try {
      const { data } = await api.get("/admin/blog").catch(() => api.get("/blog"));
      setPosts(data);
    } catch {
      toast.error("Could not load posts");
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
        toast.success("Post published");
      } else {
        const { data } = await api.put(`/blog/${editing}`, form);
        setPosts((p) => p.map((x) => (x.id === editing ? data : x)));
        toast.success("Post updated");
      }
      close();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Could not save");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this article?")) return;
    try {
      await api.delete(`/blog/${id}`);
      setPosts((p) => p.filter((x) => x.id !== id));
      toast.success("Article deleted");
    } catch {
      toast.error("Could not delete");
    }
  };

  return (
    <div className="p-6 md:p-8 lg:p-12" data-testid="admin-blog-page">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-10">
        <div>
          <div className="ngi-overline mb-2">
            <span className="ngi-rule" />Journal
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-light text-[#241E18]">Articles</h1>
        </div>
        <button
          type="button"
          onClick={openNew}
          data-testid="admin-blog-new"
          className="ngi-button-primary gap-2"
        >
          <Plus size={14} />
          <span>New article</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={save}
          className="bg-white border border-[#D7C7AE] p-6 lg:p-8 mb-10 rounded-[2px]"
          data-testid="admin-blog-form"
        >
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#D7C7AE]">
            <h2 className="font-serif text-2xl text-[#241E18]">
              {editing === "new" ? "New article" : "Edit article"}
            </h2>
            <button type="button" onClick={close} aria-label="Close article editor">
              <X size={18} />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="blog-form-title" className="ngi-page-label block mb-2">
                Title
              </label>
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
                className="w-full bg-[#FCFBF8] border border-[#D7C7AE] focus:border-[#7A5415] px-3 py-2 outline-none font-serif text-lg rounded-[2px]"
                data-testid="blog-form-title"
              />
            </div>
            <div>
              <label htmlFor="blog-form-slug" className="ngi-page-label block mb-2">
                Slug
              </label>
              <input
                id="blog-form-slug"
                required
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm({ ...form, slug: e.target.value });
                }}
                className="w-full bg-[#FCFBF8] border border-[#D7C7AE] focus:border-[#7A5415] px-3 py-2 outline-none font-serif text-lg rounded-[2px]"
                data-testid="blog-form-slug"
              />
            </div>
            <div>
              <label htmlFor="blog-form-category" className="ngi-page-label block mb-2">
                Category
              </label>
              <input
                id="blog-form-category"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-[#FCFBF8] border border-[#D7C7AE] focus:border-[#7A5415] px-3 py-2 outline-none font-serif text-lg rounded-[2px]"
              />
            </div>
            <div>
              <label htmlFor="blog-form-readtime" className="ngi-page-label block mb-2">
                Read time (min)
              </label>
              <input
                id="blog-form-readtime"
                type="number"
                min={1}
                required
                value={form.read_time}
                onChange={(e) => setForm({ ...form, read_time: Number(e.target.value) })}
                className="w-full bg-[#FCFBF8] border border-[#D7C7AE] focus:border-[#7A5415] px-3 py-2 outline-none font-serif text-lg rounded-[2px]"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="blog-form-cover" className="ngi-page-label block mb-2">
                Cover image URL
              </label>
              <input
                id="blog-form-cover"
                required
                type="url"
                value={form.cover_image}
                onChange={(e) => setForm({ ...form, cover_image: e.target.value })}
                className="w-full bg-[#FCFBF8] border border-[#D7C7AE] focus:border-[#7A5415] px-3 py-2 outline-none text-sm rounded-[2px]"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="blog-form-excerpt" className="ngi-page-label block mb-2">
                Excerpt
              </label>
              <textarea
                id="blog-form-excerpt"
                required
                rows={2}
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                className="w-full bg-[#FCFBF8] border border-[#D7C7AE] focus:border-[#7A5415] p-3 outline-none text-base resize-none rounded-[2px]"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="blog-form-content" className="ngi-page-label block mb-2">
                Content (separate paragraphs with a blank line)
              </label>
              <textarea
                id="blog-form-content"
                required
                rows={10}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className="w-full bg-[#FCFBF8] border border-[#D7C7AE] focus:border-[#7A5415] p-3 outline-none text-base resize-y rounded-[2px]"
                data-testid="blog-form-content"
              />
            </div>
            <div className="md:col-span-2 flex items-center gap-3">
              <input
                id="blog-form-published"
                type="checkbox"
                checked={!!form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="h-4 w-4 accent-[#7A5415]"
              />
              <label htmlFor="blog-form-published" className="ngi-page-label cursor-pointer">
                Published on live journal
              </label>
            </div>
          </div>

          <div className="flex items-center gap-4 mt-8 pt-6 border-t border-[#D7C7AE]">
            <button type="submit" data-testid="blog-form-save" className="ngi-button-primary">
              Save article
            </button>
            <button type="button" onClick={close} className="ngi-button-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="border-y border-[#D7C7AE] divide-y divide-[#D7C7AE] bg-white rounded-[2px]">
        {loading ? (
          <p className="py-12 text-center text-[#5E4F3D]">Loading articles…</p>
        ) : posts.length === 0 ? (
          <p className="py-12 text-center text-[#5E4F3D]">No articles yet.</p>
        ) : (
          posts.map((p) => (
            <div
              key={p.id}
              className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              data-testid={`blog-row-${p.id}`}
            >
              <div className="md:col-span-1">
                <div className="w-16 h-16 bg-[#EFE6D6] overflow-hidden rounded-[2px] border border-[#D7C7AE]">
                  <img src={p.cover_image} alt={p.title} className="w-full h-full object-cover" />
                </div>
              </div>
              <div className="md:col-span-5">
                <div className="font-serif text-xl text-[#241E18]">{p.title}</div>
                <div className="text-xs text-[#6E604F] mt-1">
                  /{p.slug} {!p.published && <span className="ml-2 text-[#7A5415] uppercase font-semibold">Draft</span>}
                </div>
              </div>
              <div className="md:col-span-2 ngi-page-label">{p.category}</div>
              <div className="md:col-span-2 text-xs text-[#6E604F]">
                {new Date(p.created_at).toLocaleDateString("en-IN")}
              </div>
              <div className="md:col-span-2 md:text-right flex items-center md:justify-end gap-4">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  aria-label={`Edit ${p.title}`}
                  data-testid={`blog-edit-${p.id}`}
                  className="text-[#241E18] hover:text-[#7A5415] p-1"
                >
                  <Edit3 size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => remove(p.id)}
                  aria-label={`Delete ${p.title}`}
                  data-testid={`blog-delete-${p.id}`}
                  className="text-[#6E604F] hover:text-[#7A5415] p-1"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
