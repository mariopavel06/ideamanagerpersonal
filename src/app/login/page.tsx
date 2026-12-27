"use client";

import { useActionState } from "react";
import { Lightbulb } from "lucide-react";

import { login, type LoginActionState } from "./actions";
import styles from "./page.module.css";

const initialState: LoginActionState = { error: null };

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(login, initialState);

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-label="Sign in">
        <div className={styles.header}>
          <div className={styles.brandRow}>
            <Lightbulb size={22} color="var(--text-primary)" strokeWidth={2} />
            <h1 className={styles.title}>Ideas Manager</h1>
          </div>
          <p className={styles.subtitle}>Sign in to access your workspace</p>
        </div>

        <form className={styles.form} action={formAction}>
          <div className={styles.field}>
            <label htmlFor="email" className={styles.label}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className={styles.input}
              disabled={isPending}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password" className={styles.label}>
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              className={styles.input}
              disabled={isPending}
              required
            />
          </div>

          {state.error && (
            <p className={styles.errorMessage} role="alert">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            className={styles.submitButton}
            disabled={isPending}
          >
            {isPending ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </section>
    </main>
  );
}
