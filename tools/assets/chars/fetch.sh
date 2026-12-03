#!/bin/sh
# Исходники персонажей (этап 4; этап 9 - плюс Mixamo из three.js) - CC0-копии паков Quaternius на GitHub (сайт quaternius.com из песочницы недоступен).
#   sh tools/assets/chars/fetch.sh /tmp/chars_src && python3 -I tools/assets/chars/build.py /tmp/chars_src game/src/assets/chars
# Universal Base Characters [Standard] и Universal Animation Library [Standard]:
#   https://github.com/NafisRayan/Animate-Rigged-Humanoid-No-Blender (папки как в архивах Quaternius, License*.txt - CC0)
# Universal Animation Library 1 и 2 (полные версии, License.txt - CC0):
#   https://github.com/tilakpatell/tilakverse-assets (quaternius/universal-animation-library*)
set -e
D="$1"; [ -n "$D" ] || { echo "usage: fetch.sh <dir>"; exit 1; }
R=https://raw.githubusercontent.com
N="NafisRayan/Animate-Rigged-Humanoid-No-Blender/HEAD/Universal%20Base%20Characters%5BStandard%5D/Universal%20Base%20Characters%5BStandard%5D"
T="tilakpatell/tilakverse-assets/HEAD/quaternius"
mkdir -p "$D/ubc/hair" "$D/ubc/ngl" "$D/ual"
curl -fsS -o "$D/ual/UAL1.glb" "$R/$T/universal-animation-library/Unreal-Godot/UAL1.glb"
curl -fsS -o "$D/ual/UAL2.glb" "$R/$T/universal-animation-library-2/Unreal-Godot/UAL2.glb"
for f in Superhero_Female_FullBody.bin Superhero_Female_FullBody.gltf Superhero_Male_FullBody.bin Superhero_Male_FullBody.gltf \
  T_Eye_Brown.png T_Eye_Normal.png T_Superhero_Male_Normal.png T_Superhero_Male_Roughness.png T_Superhero_Female_Normal.png \
  T_Superhero_Female_Roughness.png T_Hair_1_BaseColor.png T_Hair_1_Normal.png T_Hair_2_BaseColor.png T_Hair_2_Normal.png \
  T_Superhero_Male_Dark.png T_Superhero_Female_Dark_BaseColor.png; do
  curl -fsS -o "$D/ubc/$f" "$R/$N/Base%20Characters/Godot%20-%20UE/$f"
done
for f in T_Superhero_Male_Ligh.png T_Superhero_Female_Light_BaseColor.png; do curl -fsS -o "$D/ubc/$f" "$R/$N/Base%20Characters/Textures/$f"; done
for f in T_Superhero_Male_Normal.png T_Superhero_Female_Normal.png T_Hair_1_Normal.png T_Hair_2_Normal.png T_Eye_Normal.png; do
  curl -fsS -o "$D/ubc/ngl/$f" "$R/$N/Base%20Characters/Textures/Normals%20Unity%20-%20Godot/$f"
done
for h in Eyebrows_Female Eyebrows_Regular Hair_Beard Hair_Buns Hair_Buzzed Hair_BuzzedFemale Hair_Long Hair_SimpleParted; do
  for e in gltf bin; do curl -fsS -o "$D/ubc/hair/$h.$e" "$R/$N/Hairstyles/Rigged%20to%20Head%20Bone/glTF%20(Godot%20-Unreal)/$h.$e"; done
done
# glTF тел ссылаются на копии карт с суффиксом _png
cp "$D/ubc/T_Hair_1_Normal.png" "$D/ubc/T_Hair_1_Normal_png.png"; cp "$D/ubc/T_Eye_Normal.png" "$D/ubc/T_Eye_Normal_png.png"
cp "$D"/ubc/T_Hair_*.png "$D/ubc/hair/"
# этап 9: модели Mixamo из примеров three.js (Soldier - герои и руки от 1-го лица, Xbot - мужчины толпы, Michelle - женщины)
mkdir -p "$D/mixamo"
for f in Soldier.glb Xbot.glb Michelle.glb; do curl -fsS -o "$D/mixamo/$f" "$R/mrdoob/three.js/dev/examples/models/gltf/$f"; done
# этап 10.1: танцы - CMU Graphics Lab Motion Capture Database (BVH Bruce Hahne / cgspeed, копия una-dinosauria/cmu-mocap; любое использование)
mkdir -p "$D/cmu"
for t in 143/143_35 090/90_30 090/90_32 090/90_28 143/143_34 120/120_21 093/93_08 055/55_02 055/55_12 055/55_20 141/141_12; do
  curl -fsS -o "$D/cmu/$(basename $t).bvh" "$R/una-dinosauria/cmu-mocap/master/data/$t.bvh"
done
echo "готово: $D"
