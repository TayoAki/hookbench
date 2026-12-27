/** With no database, the site is personal: it shows the searches in public/data, with no accounts and no keys. */
export const personal = () => !process.env.DATABASE_URL;
