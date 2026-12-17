import { Navigate } from "react-router-dom";
import { lastRoom, randomRoom } from "../../components/roller/room";

/** /roller volta para a última sala usada neste aparelho, ou abre uma nova. */
export default function Roller() {
  return <Navigate replace to={`/roller/${lastRoom() || randomRoom()}`} />;
}
