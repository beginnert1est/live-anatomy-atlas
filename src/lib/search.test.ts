import { describe, expect, it } from 'vitest';
import { searchStructures } from './search';

const top = (query: string) => searchStructures(query)[0];

describe('search', () => {
  it.each([
    ['ACL', 'Anterior cruciate ligament'],
    ['PCL', 'Posterior cruciate ligament'],
    ['MCL', 'Medial collateral ligament of knee'],
    ['LCL', 'Lateral collateral ligament of knee'],
    ['Patella', 'Patella'],
    ['popliteal fossa', 'Popliteal fossa'],
    ["Baker's cyst", 'Popliteal fossa'],
    ['popliteal artery', 'Popliteal artery'],
    ["housemaid's knee", 'Prepatellar bursae'],
    ["de Quervain's", 'First extensor compartment'],
    ["student's elbow", 'Olecranon bursa'],
    ['trochanteric bursitis', 'Trochanteric bursae'],
    ['radial bursa', 'Radial bursa'],
    ['recurrent laryngeal nerve', 'Recurrent laryngeal nerve'],
    ['thoracic duct', 'Thoracic duct'],
    ['cystic duct', 'Cystic duct'],
    ['CBD', 'Common bile duct'],
    ["Calot's triangle", "Calot's triangle"],
    ['vagus', 'Vagus nerve (CN X)'],
    ['anterior cruciate ligment', 'Anterior cruciate ligament'],
  ])('finds %s', (query, label) => {
    expect(top(query)?.label).toBe(label);
  });

  it.each([
    ['ACL', 'Knee'],
    ['Quadriceps tendon', 'Knee'],
    ['Prepatellar bursa', 'Bursa'],
    ['Popliteal fossa', 'Space'],
    ['Popliteal fossa', 'Knee'],
    ['Prepatellar bursa', 'Knee'],
    ['Quadriceps tendon', 'Tendon'],
    ['Articular capsule of knee joint', 'Knee'],
    ['Scaphoid', 'Hand'],
    ['Talus', 'Foot'],
    ['Femur', 'Lower limb'],
    ['Sartorius', 'Lower limb'],
    ['Extensor indicis', 'Upper limb'],
    ['Humerus', 'Upper limb'],
  ])('labels %s as %s', (query, region) => {
    expect(top(query)?.sublabel.split(' · ')).toContain(region);
  });

  it('still says left and right when one twin has no suffix in the model', () => {
    expect(top('Ulnopisiform ligament')?.sublabel).toContain('left and right');
  });

  it('does not call a single structure left and right because its branches are', () => {
    expect(top('Superior vena cava')?.sublabel).not.toContain('left and right');
  });

  it('returns nothing for an empty search', () => {
    expect(searchStructures('  ')).toEqual([]);
  });
});
