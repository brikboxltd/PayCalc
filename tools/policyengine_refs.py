"""Regenerate independent reference figures with PolicyEngine (open-source tax models).

  pip install policyengine-uk policyengine-us
  python3 tools/policyengine_refs.py uk > test/fixtures/uk.json
  python3 tools/policyengine_refs.py us > test/fixtures/us.json
"""
import json, sys

def uk():
    from policyengine_uk import Simulation
    out = []
    for sal in [15000, 25000, 35000, 50270, 60000, 80000, 100000, 110000, 125140, 150000, 250000]:
        for region in ['LONDON', 'SCOTLAND']:
            sit = {"people": {"p": {"age": {"2026": 35}, "employment_income": {"2026": sal}}},
                   "benunits": {"b": {"members": ["p"]}},
                   "households": {"h": {"members": ["p"], "region": {"2026": region}}}}
            s = Simulation(situation=sit)
            out.append({"gross": sal, "region": "scotland" if region == "SCOTLAND" else "ruk",
                        "income_tax": round(float(s.calculate("income_tax", 2026)[0]), 2),
                        "ni": round(float(s.calculate("ni_employee", 2026)[0]), 2)})
    return out

def us():
    from policyengine_us import Simulation
    out = []
    for st in "TX,CA,NY,IL,PA,NC,GA,MA,CO,AZ,VA,NJ,OH,MI,MN,OR".split(','):
        for sal in [20000, 45000, 75000, 120000, 250000]:
            sit = {"people": {"p": {"age": {"2026": 35}, "employment_income": {"2026": sal}}},
                   "tax_units": {"t": {"members": ["p"]}}, "spm_units": {"s": {"members": ["p"]}},
                   "families": {"f": {"members": ["p"]}}, "marital_units": {"m": {"members": ["p"]}},
                   "households": {"h": {"members": ["p"], "state_name": {"2026": st}}}}
            s = Simulation(situation=sit)
            g = lambda v: round(float(s.calculate(v, 2026)[0]), 2)
            out.append({"gross": sal, "state": st, "federal": g("income_tax"), "state_tax": g("state_income_tax"),
                        "ss": g("employee_social_security_tax"), "medicare": g("employee_medicare_tax")})
    return out

print(json.dumps({"uk": uk, "us": us}[sys.argv[1]](), indent=0))
