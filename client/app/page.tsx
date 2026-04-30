import { MemeList } from "@/components/MemeList";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <MemeList />
    </main>
  );
}
