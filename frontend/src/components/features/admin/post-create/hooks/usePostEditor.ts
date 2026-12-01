"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { getOutline, parseContent } from "@/src/lib/article-outline";
import { laHtml, anchorizeHeadings } from "@/src/lib/post-html";
import { ADMIN_POST_CREATE as C } from "@/src/constants/admin/post-create-page";
import { ADMIN_POSTS } from "@/src/constants/admin/posts-page";
import { getErrorMessage } from "@/src/services/apiHelper";
import { postService, type Topic } from "@/src/services/post";

/** Viet bai moi hoac sua bai (?id=...), xem truoc muc luc, luu / dang. */
export function usePostEditor() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id");
  const isEdit = Boolean(id);

  const [topics, setTopics] = useState<Topic[]>([]);
  const [loadingPost, setLoadingPost] = useState(isEdit);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [topic, setTopic] = useState<string>(C.defaultTopic);
  const [tags, setTags] = useState<string[]>([]);
  const [usedTags, setUsedTags] = useState<string[]>([]);
  const [image, setImage] = useState("");
  const [published, setPublished] = useState(true);
  const [slug, setSlug] = useState("");

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    postService
      .getTopics()
      .then(setTopics)
      .catch(() => setTopics([]));

    // Goi y tag = nhung tag hay dung nhat o cac bai gan day, de cac bai cung
    // chu de viet tag giong nhau ("React" chu khong luc "ReactJS" luc "react").
    postService
      .getAdminPosts({ limit: 50 })
      .then((r) => setUsedTags(rankTags(r.posts.flatMap((p) => p.tags ?? []))))
      .catch(() => setUsedTags([]));
  }, []);

  // Lay bai cu khi sua. Dung /admin/:id chu khong phai /:slug vi ham cong khai
  // co dinh loc isPublished: true - ban nhap se ra 404.
  useEffect(() => {
    if (!id) return;
    let cancel = false;
    postService
      .getAdminPost(id)
      .then((p) => {
        if (cancel) return;
        setTitle(p.title);
        setDescription(p.excerpt);
        setContent(p.content ?? "");
        setTopic(p.topic);
        setTags(p.tags ?? []);
        setImage(p.thumbnail ?? "");
        setPublished(p.isPublished !== false);
        setSlug(p.slug);
      })
      .catch((err) => {
        if (!cancel) setErrorMessage(getErrorMessage(err, C.messages.loadFailed));
      })
      .finally(() => {
        if (!cancel) setLoadingPost(false);
      });
    return () => {
      cancel = true;
    };
  }, [id]);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(""), 4000);
    return () => clearTimeout(t);
  }, [success]);

  // Muc luc o trang doc duoc dung tu chinh nhung dong nay. Hien ra day de
  // nguoi viet biet ngay dong nao da thanh de muc, thay vi dang xong moi phat
  // hien menu ben trai bai trong khong.
  const outline = useMemo(
    () =>
      laHtml(content)
        ? anchorizeHeadings(content).outline
        : getOutline(parseContent(content)),
    [content],
  );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    // Nut da khoa khi dang luu, nhung Enter trong o nhap van goi submit duoc.
    if (saving) return;
    setErrorMessage("");
    setSuccess("");

    if (!title.trim() || !description.trim() || !content.trim()) {
      setErrorMessage(C.messages.required);
      return;
    }

    const dl = {
      title: title.trim(),
      excerpt: description.trim(),
      content: content.trim(),
      topic: topic,
      tags: tags.slice(0, C.maxTags),
      thumbnail: image.trim(),
      isPublished: published,
    };

    setSaving(true);
    let leaving = false;
    try {
      if (id) {
        const p = await postService.updatePost(id, dl);
        setSlug(p.slug);
        setSuccess(C.messages.saved);
      } else {
        const p = await postService.createPost(dl);
        // Ve danh sach, KHONG o lai trang soan o che do sua. Truoc day trang
        // chuyen sang ?id=<bai vua tao> voi nguyen noi dung cu: nguoi viet
        // tuong van la form trong, Ctrl+A dan bai tiep theo roi bam luu - va
        // GHI DE len bai vua dang (bai da dang con giu nguyen slug cu).
        // replace: nut Back khong quay lai mot form vua gui xong.
        leaving = true;
        router.replace(ADMIN_POSTS.savedHref(published ? "published" : "draft", p.title));
      }
    } catch (err) {
      // Bai bi bo loc noi dung chan cung ve day - thong bao tu may chu noi ro
      // truong nao vi pham.
      setErrorMessage(getErrorMessage(err, C.messages.saveFailed));
    } finally {
      // Dang chuyen trang thi giu nut khoa den luc roi trang: router.replace
      // khong cho trang moi tai xong, mo khoa o day la con mot khoang bam lai
      // duoc va tao them bai thu hai.
      if (!leaving) setSaving(false);
    }
  };

  return {
    isEdit,
    topics,
    loadingPost,
    tieuDe: title,
    setTitle,
    moTa: description,
    setDescription,
    noiDung: content,
    setContent,
    topic,
    setTopic,
    tags,
    setTags,
    tagSuggestions: mergeSuggestions(usedTags, C.classify.defaultSuggestions),
    anh: image,
    setImage,
    published,
    setPublished,
    slug,
    saving,
    loi: errorMessage,
    success,
    outline,
    luu: save,
  };
}

/** Dem so lan xuat hien (khong phan biet hoa thuong), giu cach viet gap dau tien. */
function rankTags(all: string[]) {
  const counts = new Map<string, { tag: string; n: number }>();
  for (const raw of all) {
    const tag = raw.trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    const hit = counts.get(key);
    if (hit) hit.n += 1;
    else counts.set(key, { tag, n: 1 });
  }
  return [...counts.values()].sort((a, b) => b.n - a.n).map((x) => x.tag);
}

/** Tag da dung truoc, roi bo mac dinh; bo trung, toi da 8 nut. */
function mergeSuggestions(used: string[], defaults: readonly string[]) {
  const seen = new Set<string>();
  return [...used, ...defaults]
    .filter((t) => {
      const key = t.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8);
}

export type PostEditorState = ReturnType<typeof usePostEditor>;
