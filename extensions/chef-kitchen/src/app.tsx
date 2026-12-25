import { definePlugin } from "@chef/plugin-sdk/app";

import { KitchenIcon } from "./art.tsx";
import { kitchenPage } from "./Kitchen.tsx";
import { styles } from "./styles.ts";

export default definePlugin((chef) => {
  chef.styles(styles);
  chef.page({
    id: "kitchen",
    title: "Kitchen",
    icon: KitchenIcon,
    sidebar: true,
    component: kitchenPage(chef),
  });
});
