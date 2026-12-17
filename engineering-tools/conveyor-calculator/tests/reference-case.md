# V1.1 independent reference calculation

This reference case is intended for a manual cross-check of the browser calculator. It is a simplified horizontal slider-bed example, not a conveyor design recommendation.

## Inputs

| Input | Value |
|---|---:|
| Centre distance | 1,500 mm |
| Inclination | 0° |
| Payload mass | 100 kg |
| Belt speed | 0.25 m/s |
| Acceleration time | 2 s |
| Belt mass per unit length | 2 kg/m |
| Drive and tail pulley diameter | 100 mm each |
| Drive pulley mass / bore | 3 kg / 40 mm |
| Tail pulley mass / bore | 2 kg / 30 mm |
| Friction coefficient | 0.03 |
| Drive / tail direct MOI | Not entered |
| Idlers | None |
| Motor speed | 1,440 RPM |
| Gearbox ratio | Automatic |
| Gearbox / coupling / motor efficiency | 90% / 98% / 88% |
| Service factor | 1.5 |

## Independently calculated checkpoints

| Output | Expected result | Unit |
|---|---:|---|
| Approximate belt loop length | 3.314159 | m |
| Belt mass | 6.628319 | kg |
| Translating mass | 106.628319 | kg |
| Normal load | 1,045.666600 | N |
| Simplified slider resistance | 31.369998 | N |
| Drive pulley target speed | 47.746483 | RPM |
| Drive angular velocity | 5.000000 | rad/s |
| Angular acceleration | 2.500000 | rad/s² |
| Drive pulley MOI | 0.004350 | kg·m² |
| Tail pulley MOI | 0.002725 | kg·m² |
| Translating mass equivalent MOI | 0.266571 | kg·m² |
| Total system MOI | 0.273646 | kg·m² |
| Steady resistance torque | 1.568500 | N·m |
| Acceleration torque | 0.684114 | N·m |
| Peak drive torque | 2.252614 | N·m |
| Design drive torque | 3.378922 | N·m |
| Required drive mechanical power | 0.007842 | kW |
| Required motor shaft power | 0.008892 | kW |
| Recommended standard motor rating | 0.12 | kW |
| Automatic gearbox ratio | 30:1 | ratio |
| Gearbox output speed | 48 | RPM |
| Actual belt speed | 0.251327 | m/s |
| Estimated motor electrical input | 0.010104 | kW |

Small differences from display rounding are acceptable. The motor recommendation is the larger of the power-based and design-torque-based preliminary ratings, rounded up to the next candidate rating.

## Physics checks

- Translating payload and belt mass contribute equivalent inertia (J=m r^2); acceleration force is not added separately to belt pull.
- Tail pulley inertia is reflected to the drive shaft by the squared angular-speed ratio.
- The direct resistance method must replace, not duplicate, coefficient-derived resistance.
- This example excludes motor and gearbox inertia because no values are supplied; the live app should display its missing-data warnings.
- Starting torque curves, thermal duty, gearbox thermal capacity, belt traction and manufacturer-specific limits still require independent verification.
