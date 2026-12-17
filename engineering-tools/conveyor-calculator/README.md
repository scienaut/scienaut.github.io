# Belt Conveyor Engineering Calculator — V1.1

A browser-based preliminary calculator for belt conveyor resistance, translating and rotating inertia, drive torque, motor power and gearbox ratio.

## Run
Open `index.html` through a local web server or the hosted GitHub Pages URL. The app uses native HTML, CSS and JavaScript modules and has no build step or external runtime dependency.

For a local server with Python:
```sh
python -m http.server 8000
```
Then open `http://localhost:8000/engineering-tools/conveyor-calculator/` from the repository root.

## Calculation conventions

All internal calculations use SI units:
- Length: m
- Mass: kg
- Force: N
- Torque: N·m
- Moment of inertia: kg·m²
- Linear speed: m/s
- Angular speed: rad/s
- Power: W internally and kW for display
- Time: s

Conversions:
- mm to m: divide by 1000
- degrees to radians: multiply by π/180
- RPM to rad/s: multiply by 2π/60
- efficiency percent to decimal: divide by 100

## Implemented equations

- Approximate belt loop length: (L_b \approx 2C + \frac{\pi(D_d+D_t)}{2})
- Belt mass: (m_b = m' L_b)
- Translating mass: (m_{tr}=m_p+m_b)
- Normal load: (N=m_{tr}g\cos\theta)
- Simplified coefficient resistance: (F_c=\mu N)
- Payload gravity component: (F_g=\pm m_p g\sin\theta)
- Steady resistance: (F_s=F_c+F_{bearing}+F_{other}+F_g)
- Drive pulley speed: (n_d=\frac{60v}{\pi D_d})
- Angular velocity: (\omega_d=v/r_d)
- Linear acceleration: (a=v/t_a) for a start from rest and constant acceleration
- Angular acceleration: (\alpha=a/r_d)
- Translating mass equivalent inertia: (J_{tr}=m_{tr}r_d^2)
- Uniform hollow cylinder inertia: (J=\frac12m(r_o^2+r_i^2))
- Inertia reflection: (J_{ref}=J_c(\omega_c/\omega_d)^2)
- Motor / gearbox input inertia reflected to gearbox output: (J_{ref}=J_{input}i^2)
- Resistance torque: (T_s=F_s r_d)
- Acceleration torque: (T_a=J_{total}\alpha)
- Peak drive torque estimate: (T_{peak}=T_s+T_a)
- Drive mechanical power at steady speed: (P_d=|T_s\omega_d|)
- Motor shaft power estimate: (P_m=P_d/(\eta_{gb}\eta_c))
- Electrical input power estimate: (P_e=P_m/\eta_m)
- Motor torque from power: (T_m=9550P_m/n_m), with kW and RPM
- Gearbox output torque estimate: (T_{out}=T_m i\eta_{gb}\eta_c)

## Important assumptions and limitations

1. The resistance coefficient model is deliberately simplified. It applies the selected coefficient to the calculated normal load. It is not a full ISO 5048 or CEMA conveyor resistance model.
2. Direct resistance force is an alternative to the coefficient-derived resistance. Do not enter the same resistance again as bearing or additional resistance.
3. Payload gravity is included separately for incline direction. The belt's own gravitational effect is not separately modelled as a full conveyor tension distribution.
4. Translating payload and belt mass are converted to equivalent drive-shaft inertia. Their acceleration force is not added a second time to belt pull, avoiding double counting.
5. Other pulleys and idlers are reflected to the drive pulley shaft using their belt-speed angular velocity ratio.
6. The drive pulley uses entered direct MOI or a uniform hollow-cylinder approximation. The tail pulley, additional components and idlers use direct MOI or the stated simplified cylinder approximation.
7. Motor and gearbox input inertias are reflected using the gearbox ratio squared. Gearbox output inertia is added directly. Manufacturer inertia reference conventions must be checked.
8. The model assumes no belt slip and constant acceleration from rest over the entered acceleration time.
9. Motor power recommendation is a preliminary rating based on steady power with the selected service factor. It is not a substitute for motor starting/peak torque curves, thermal duty, starts-per-hour limits, inverter limits or manufacturer selection.
10. Standard gearbox ratios and motor ratings are candidate lists only. Actual availability and ratings depend on supplier series.
11. Downhill/overhauling operation may require braking or regenerative capability; the warning is not a brake design.
12. Duty cycle and hours/day are used for estimated energy only. Thermal validation is not implemented.
13. The app does not certify designs or claim compliance with ISO 5048, CEMA, IEC or manufacturer-specific selection rules.

## Version history

- V1.1 — Rebuilt input structure, optional idlers, direct/coeff resistance modes, SI-unit calculations, reflected inertia, motor power output, optional user gearbox ratio and preliminary standard ratio recommendation.
- V0.1.0 — Preserved in `../archive/conveyor-calculator-v0.1.0/`.

## Engineering use

Verify actual belt mass, conveyor resistance, pulley and roller MOI, gearbox efficiency, motor inertia, starting torque, thermal duty and gearbox ratings from project measurements and manufacturer datasheets before release for manufacture.
