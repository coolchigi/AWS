import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import BlogCards from "../components/BlogCards/BlogCards";
import Intro from "../components/Intro/Intro";
import SectionHead from "../components/SectionHead/SectionHead";
import type { ScrollState } from "../components/SectionLink/SectionLink";
import Timeline from "../components/Timeline/Timeline";
import { HOME_TITLE, useDocumentTitle } from "../hooks/useDocumentTitle";
import { getAllPosts } from "../utils/blog";

const HomePage: React.FC = () => {
  const location = useLocation();
  const latestPosts = getAllPosts()
    .filter((post) => !post.series)
    .slice(0, 2);

  useDocumentTitle(
    {
      title: HOME_TITLE,
      description:
        "Chigozirim Eke builds agentic systems, and she has worked across the software development lifecycle, from quality engineering at TD Bank to DevOps and SRE at Nokia, to cloud infrastructure at SurveyMonkey.",
      type: "website",
    }
  );

  // Sidebar links pass the section to scroll to in router state (see SectionLink)
  useEffect(() => {
    const target = (location.state as ScrollState | null)?.scrollTo;
    if (!target) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (target === "top") {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    document.getElementById(target)?.scrollIntoView({ behavior });
  }, [location.key, location.state]);

  return (
    <>
      <Intro />

      <Timeline />

      <section id="posts" aria-labelledby="posts-title">
        <SectionHead id="posts-title" title="Blogs" link={{ to: "/blog", label: "All blogs" }} />
        <BlogCards posts={latestPosts} />
      </section>
    </>
  );
};

export default HomePage;
