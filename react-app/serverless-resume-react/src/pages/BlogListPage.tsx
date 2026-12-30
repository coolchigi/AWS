import React from "react";
import BlogCards from "../components/BlogCards/BlogCards";
import { pageTitleClass } from "../components/ui";
import { useDocumentTitle, withSiteName } from "../hooks/useDocumentTitle";
import { getAllPosts } from "../utils/blog";

const BlogListPage: React.FC = () => {
  const posts = getAllPosts().filter((post) => !post.series);

  useDocumentTitle(
    {
      title: withSiteName("Blogs"),
      description:
        "Writing by Chigozirim Eke on serverless AWS, AI agents, container sandboxes and the tools behind her cloud projects.",
      type: "website",
    }
  );

  return (
    <section aria-labelledby="blogs-title">
      <h1 id="blogs-title" className={`${pageTitleClass} mb-6`}>
        Blogs
      </h1>
      <BlogCards posts={posts} />
    </section>
  );
};

export default BlogListPage;
