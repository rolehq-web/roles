import db from "./db.js";

// Small helpers for the most common writes. Table and column names must come from your code,
// never from the request (only the values are sent as $1, $2… parameters).
const query = {
    // const user = await query.insertQuery("users", { email, mobile_number });
    // Returns the new row (with its id)
    async insertQuery(table, data) {
        const columns = Object.keys(data);
        const values = Object.values(data);
        const placeholders = columns.map((column, index) => `$${index + 1}`);

        const sql = `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders.join(", ")}) RETURNING *`;
        const result = await db.query(sql, values);
        return result.rows[0];
    },

    // const user = await query.updateQuery("users", { full_name }, userId);
    // Returns the updated row, or undefined when no row has that id
    async updateQuery(table, data, id) {
        const columns = Object.keys(data);
        const values = Object.values(data);
        const setList = columns.map((column, index) => `${column} = $${index + 1}`);

        const sql = `UPDATE ${table} SET ${setList.join(", ")} WHERE id = $${columns.length + 1} RETURNING *`;
        const result = await db.query(sql, [...values, id]);
        return result.rows[0];
    },
};

export default query;
