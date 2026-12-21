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
    ['right lymphatic duct', 'Right lymphatic duct'],
    ['bronchomediastinal trunk', 'Right jugular, subclavian and bronchomediastinal trunks'],
    ['wisdom teeth', 'Third molars (wisdom teeth)'],
    ['false vocal cords', 'False vocal cords'],
    ['vestibular ligament', 'Vestibular ligament'],
    ['ventricular ligament', 'Vestibular ligament'],
    ['cricopharyngeal ligament', 'Cricopharyngeal ligament'],
    ['nasopharynx', 'Nasopharynx'],
    ['finger pulleys', 'Finger flexor pulleys'],
    ['A2 pulley', 'Finger flexor pulleys'],
    ['trigger thumb', 'Thumb flexor pulleys'],
    ['palmar fascia', 'Palmar aponeurosis'],
    ['Dupuytren', 'Palmar aponeurosis'],
    ['thenar fascia', 'Thenar and hypothenar fasciae'],
    ['hypothenar fascia', 'Thenar and hypothenar fasciae'],
    ['ulnar bursa', 'Ulnar bursa (common flexor sheath)'],
    ['proper hepatic artery', 'Hepatic artery'],
    ['cystic artery', 'Cystic artery'],
    ['portal triad', 'Portal triad'],
    ['peroneal retinaculum', 'Fibular retinacula'],
    ['superior fibular retinaculum', 'Fibular retinacula'],
    ['ankle retinacula', 'Ankle retinacula'],
    ['toe tendon sheaths', 'Tendon sheaths of toes'],
    ['cystic duct', 'Cystic duct'],
    ['CBD', 'Common bile duct'],
    ["Calot's triangle", "Calot's triangle"],
    ['vagus', 'Vagus nerve (CN X)'],
    ['caecum', 'Caecum'],
    ['ileum', 'Ileum'],
    ['rectum', 'Rectum'],
    ['pericardium', 'Pericardium'],
    ['mitral valve', 'Mitral valve'],
    ['tricuspid', 'Tricuspid valve'],
    ['conus elasticus', 'Conus elasticus'],
    ['TMJ', 'Temporomandibular joint (TMJ)'],
    ['AC joint', 'Acromioclavicular joint'],
    ['ATFL', 'Anterior talofibular ligament'],
    ['IT band', 'Iliotibial tract'],
    ['iliopsoas bursitis', 'Iliopectineal bursa'],
    ['shoulder joint', 'Shoulder joint'],
    ['hip', 'Hip joint'],
    ['vocal cords', 'Vocal cords'],
    ['plantar fasciitis', 'Plantar aponeurosis'],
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

  it('opens the facts of the parts in a group', () => {
    expect(top('hip joint').items).toContainEqual({ kind: 'structure', id: 'ligament-head-femur' });
    expect(top('radial bursa').items).toEqual([{ kind: 'mesh', name: 'Tendon sheath of flexor pollicis longus.l' }]);
  });

  it('returns nothing for an empty search', () => {
    expect(searchStructures('  ')).toEqual([]);
  });
});
