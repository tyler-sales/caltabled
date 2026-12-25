/** Owner tools exist only on the owner's machine: `npm run dev` sets BT_LOCAL_ADMIN=1. */
export const isLocalAdmin = () => process.env.BT_LOCAL_ADMIN === "1";
