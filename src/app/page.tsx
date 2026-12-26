"use client";

import { useState } from "react";

import Header from "./components/Header";
import MainIdeas from "./components/MainIdeas";
import AddIdea from "./components/AddIdea";
import IdeaAdder from "./components/IdeaAdder";

import styles from "./page.module.css";

export default function Home() {
  const [ideaAdderVisible, setIdeaAdderVisible] = useState(false);

  const closeIdeaAdder = () => {
    setIdeaAdderVisible(false);
  };

  return (
    <main>
      <Header />
      <MainIdeas />
      <AddIdea setIdeaAdderVisible={setIdeaAdderVisible} />

      <IdeaAdder isOpen={ideaAdderVisible} onClose={closeIdeaAdder} />
    </main>
  );
}
