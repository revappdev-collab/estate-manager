import { createFileRoute } from "@tanstack/react-router";
import { MaintenanceFormScreen } from "@/screens/estate/EstateScreens";

export const Route = createFileRoute("/app/maintenance/new")({
  component: MaintenanceFormScreen,
});
