import { json } from "../../_lib/auth.js";
export const onRequestGet = ({ data: { user } }) => json(200, { email: user.email, role: user.role, expires: user.started + 43200 });
