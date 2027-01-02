import {
  CloudIcon,
  CogIcon,
  CylinderIcon,
  DropletIcon,
  FuelIcon,
  GaugeIcon,
  LeafIcon,
  RotateCwIcon,
  TimerIcon,
  ZapIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

export type CarSpec = { label: string; value: string; icon: LucideIcon }

/** Rick's car, as its registration and maker's data describe it. */
export const car = {
  name: "Volkswagen Tiguan R-Line",
  engine: "1.5 eTSI mild hybrid",
  year: 2024,
  colour: "Blue",
  specs: [
    {
      label: "Engine",
      value: "1,498 cc, 4 cylinders, turbocharged",
      icon: CylinderIcon,
    },
    { label: "Fuel", value: "Petrol, mild hybrid", icon: FuelIcon },
    { label: "Power", value: "148 bhp", icon: ZapIcon },
    { label: "Torque", value: "250 Nm at 1,500 rpm", icon: RotateCwIcon },
    { label: "Gearbox", value: "7-speed semi-automatic", icon: CogIcon },
    { label: "0–100 km/h", value: "9.1 s", icon: TimerIcon },
    // The maker's figures are in mph and UK mpg
    { label: "Top speed", value: "209 km/h (130 mph)", icon: GaugeIcon },
    {
      label: "Consumption",
      value: "6.5 l/100 km (43.2 mpg)",
      icon: DropletIcon,
    },
    { label: "CO₂", value: "150 g/km, band F", icon: CloudIcon },
    { label: "Emissions", value: "Euro 6d", icon: LeafIcon },
  ] satisfies Array<CarSpec>,
}
