import { definePlugin } from "@usechef/plugin-sdk/app";

import { kitchenPage } from "./Kitchen.tsx";
import { styles } from "./styles.ts";

const PotIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.25"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 7h10v4.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM1.5 8.5H3M13 8.5h1.5M6 2.5v2M10 2.5v2M8 2v2" />
  </svg>
);

export default definePlugin((chef) => {
  chef.styles(styles);
  chef.page({
    id: "kitchen",
    title: "Kitchen",
    icon: PotIcon,
    sidebar: true,
    component: kitchenPage(chef),
  });
});
