# Photography credits and reproduction

The project includes 118 distinct photographs from [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia). The [source records](../data/photo-sources.json) give the title, author, requested credit, original URL, downloaded version, licence, file page, target destination, original dimensions, alternative text, access date and checksum. The [published manifest](../IMAGE_MANIFEST.json) adds paths, dimensions and sizes for all web versions.

The selected files’ MediaWiki imageinfo metadata was checked on 16 December 2026. The selection excludes images that lacked usable attribution or carried unreviewed licences. The four encodes per photograph were checked against each destination and manifest. All 472 files together occupy 42,752,844 bytes. Original scene illustrations and model assets are counted separately.

## Credits and changes

Keep the author, title, Commons link and exact linked licence together. Identify any changes. Bharat360 resizes and re-encodes each image, and the display may crop or grade it. Adapted images retain the same licence as their original. Commercial reuse and changes are permitted under the listed Creative Commons terms. ShareAlike requires the same licence for adaptations. No endorsement by a photographer is implied. Third-party rights, including privacy and trademarks, can require separate review.

| Licence | Files |
| --- | ---: |
| [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 72 |
| [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | 25 |
| [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | 1 |
| [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 7 |
| [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | 7 |
| [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | 6 |

## Rebuild

Run from the project root with Python 3.12, Node and dependencies installed using `npm ci`.

~~~sh
python scripts/fetch_destination_images.py
python scripts/optimize_images.py
~~~

Use `--id taj-mahal` on the fetch command to download one approved source. The optimizer expects the whole set. It calls Sharp to produce WebP hero, card and thumbnail sizes plus a mobile AVIF. It reuses completed outputs where the source checksum matches. For a clean build, run the commands in a new copy without a previous manifest or derivative files.

The cache, download cap and HTTP settings are described in [places.md](places.md). The checksum identifies the downloaded image, usually the 1920-pixel Wikimedia derivative. If Commons re-encodes it, changes the original, or withdraws a file, verify the new file page, permissions, authorship and image content before repinning it. A failed checksum prevents unreviewed replacement. The app uses local assets, with no live Commons API dependency.

## Individual photographs

Each row links to its source file and licence. The credit applies to all local render sizes for that destination.

| Destination | Source | Credit | Licence |
| --- | --- | --- | --- |
| Taj Mahal | [Taj Mahal (Edited).jpeg](https://commons.wikimedia.org/wiki/File:Taj_Mahal_%28Edited%29.jpeg) | © Yann Forget / Wikimedia Commons, edited by Jim Carter | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Hawa Mahal | [East facade Hawa Mahal Jaipur from ground level (July 2022) - img 01.jpg](https://commons.wikimedia.org/wiki/File:East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg) | Chainwit. | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Golden Temple | [The Golden Temple of Amrithsar 7.jpg](https://commons.wikimedia.org/wiki/File:The_Golden_Temple_of_Amrithsar_7.jpg) | Shagil Kannur | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Gateway of India | [Gateway of India by Manan Jain.jpg](https://commons.wikimedia.org/wiki/File:Gateway_of_India_by_Manan_Jain.jpg) | Manan Jain (Mananjainhsr) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| India Gate | [India Gate front.jpg](https://commons.wikimedia.org/wiki/File:India_Gate_front.jpg) | AKS.9955 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Mahabodhi Temple | [Mahabodhitemple.jpg](https://commons.wikimedia.org/wiki/File:Mahabodhitemple.jpg) | Bpilgrim | [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5) |
| Sanchi Stupa | [East Gateway - Stupa 1 - Sanchi Hill 2013-02-21 4398.JPG](https://commons.wikimedia.org/wiki/File:East_Gateway_-_Stupa_1_-_Sanchi_Hill_2013-02-21_4398.JPG) | Biswarup Ganguly | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| Khajuraho Group of Monuments | [1 Khajuraho.jpg](https://commons.wikimedia.org/wiki/File:1_Khajuraho.jpg) | PLBechly | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Qutub Minar | [Qutb Minar 2022.jpg](https://commons.wikimedia.org/wiki/File:Qutb_Minar_2022.jpg) | Wasir kasab | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| Charminar | [Charminar Hyderabad 1.jpg](https://commons.wikimedia.org/wiki/File:Charminar_Hyderabad_1.jpg) | DidierTais | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Agra Fort | [Agra Fort 2.jpg](https://commons.wikimedia.org/wiki/File:Agra_Fort_2.jpg) | Argha1812 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Mysore Palace | [The Mysore Palace Full View.jpg](https://commons.wikimedia.org/wiki/File:The_Mysore_Palace_Full_View.jpg) | TheSachuHopes | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Red Fort | [Delhi fort.jpg](https://commons.wikimedia.org/wiki/File:Delhi_fort.jpg) | PerSona77 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Kashi Vishwanath Temple | [Kashi Vishwanath.jpg](https://commons.wikimedia.org/wiki/File:Kashi_Vishwanath.jpg) | Architkumar1234 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Tomb of Itimad-ud-Daulah | [Itimad-ud-daulah Tomb 06.jpg](https://commons.wikimedia.org/wiki/File:Itimad-ud-daulah_Tomb_06.jpg) | Dycvoelectecr | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Amber Fort | [20191219 Fort Amber, Amer, Jaipur 0955 9481.jpg](https://commons.wikimedia.org/wiki/File:20191219_Fort_Amber,_Amer,_Jaipur_0955_9481.jpg) | Jakub Hałun | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Lotus Temple | [LotusDelhi.jpg](https://commons.wikimedia.org/wiki/File:LotusDelhi.jpg) | Vandelizer | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| Kailasa Temple, Ellora | [Kailasa Temple at Ellora Caves.jpg](https://commons.wikimedia.org/wiki/File:Kailasa_Temple_at_Ellora_Caves.jpg) | Rohit14400 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Jagannath Temple, Puri | [Shri Jagannath temple.jpg](https://commons.wikimedia.org/wiki/File:Shri_Jagannath_temple.jpg) | Prachites | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Meenakshi Temple | [An aerial view of Madurai city from atop of Meenakshi Amman temple.jpg](https://commons.wikimedia.org/wiki/File:An_aerial_view_of_Madurai_city_from_atop_of_Meenakshi_Amman_temple.jpg) | எஸ்ஸார் | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| Kedarnath Temple | [Kedarnath Temple in Rainy season.jpg](https://commons.wikimedia.org/wiki/File:Kedarnath_Temple_in_Rainy_season.jpg) | Shivam Kumar 766 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Konark Sun Temple | [Konarka Temple.jpg](https://commons.wikimedia.org/wiki/File:Konarka_Temple.jpg) | Subham9423 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Mehtab Bagh | [Mehtab Bagh facing Taj Mahal.JPG](https://commons.wikimedia.org/wiki/File:Mehtab_Bagh_facing_Taj_Mahal.JPG) | g.kaustav | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Victoria Memorial, Kolkata | [Victoria Memorial situated in Kolkata.jpg](https://commons.wikimedia.org/wiki/File:Victoria_Memorial_situated_in_Kolkata.jpg) | Subhrajyoti07 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Statue of Unity | [Statue of Unity.jpg](https://commons.wikimedia.org/wiki/File:Statue_of_Unity.jpg) | Snehrashmi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Ajanta Caves | [14 Ajanta Caves overview.jpg](https://commons.wikimedia.org/wiki/File:14_Ajanta_Caves_overview.jpg) | Ms Sarah Welch | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Chhatrapati Shivaji Maharaj Terminus | [Chhatrapati shivaji terminus, esterno 01.jpg](https://commons.wikimedia.org/wiki/File:Chhatrapati_shivaji_terminus,_esterno_01.jpg) | Sailko | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| Fatehpur Sikri | [Fatehput Sikiri Buland Darwaza gate 2010.jpg](https://commons.wikimedia.org/wiki/File:Fatehput_Sikiri_Buland_Darwaza_gate_2010.jpg) | Marcin Białek | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Elephanta Caves | [Elephanta Caves Trimurti.jpg](https://commons.wikimedia.org/wiki/File:Elephanta_Caves_Trimurti.jpg) | Christian Haugen | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| Chhatrapati Shivaji Maharaj Vastu Sangrahalaya | [Chhatrapati Shivaji Maharaj Vastu Sangrahalaya.jpg](https://commons.wikimedia.org/wiki/File:Chhatrapati_Shivaji_Maharaj_Vastu_Sangrahalaya.jpg) | Anoop Ravi | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Ellora Caves | [Ellora Caves 20180920 120042.jpg](https://commons.wikimedia.org/wiki/File:Ellora_Caves_20180920_120042.jpg) | Vengolis | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Jama Masjid, Delhi | [Jama Masjid - In the Noon.jpg](https://commons.wikimedia.org/wiki/File:Jama_Masjid_-_In_the_Noon.jpg) | Bikashrd | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Lodi Gardens | [Lodhi Gardens on a sunny day.jpg](https://commons.wikimedia.org/wiki/File:Lodhi_Gardens_on_a_sunny_day.jpg) | Amaninder | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Purana Qila | [Purana Qila 01.jpg](https://commons.wikimedia.org/wiki/File:Purana_Qila_01.jpg) | Airknight at English Wikipedia | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| Jallianwala Bagh | [Jallianwala Bagh, Amritsar 01.jpg](https://commons.wikimedia.org/wiki/File:Jallianwala_Bagh,_Amritsar_01.jpg) | Bernard Gagnon | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Jantar Mantar, Jaipur | [Jantar Mantar (Jaipur) ni14-40.jpg](https://commons.wikimedia.org/wiki/File:Jantar_Mantar_%28Jaipur%29_ni14-40.jpg) | G41rn8 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Jantar Mantar, New Delhi | [Jantar Mantar, New Delhi (Misra Yantra).jpg](https://commons.wikimedia.org/wiki/File:Jantar_Mantar,_New_Delhi_%28Misra_Yantra%29.jpg) | AKS.9955 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| National Museum of India | [India national museum 01.jpg](https://commons.wikimedia.org/wiki/File:India_national_museum_01.jpg) | Miya.m | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Jal Mahal | [JAL MAHAL , JAIPUR.jpg](https://commons.wikimedia.org/wiki/File:JAL_MAHAL_,_JAIPUR.jpg) | Piyushsh9 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Nahargarh Fort | [Nahargarh 13.jpg](https://commons.wikimedia.org/wiki/File:Nahargarh_13.jpg) | Sanyam Bahga | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Tomb of Akbar | [Akbar's Tomb in Sikandra 15.jpg](https://commons.wikimedia.org/wiki/File:Akbar%27s_Tomb_in_Sikandra_15.jpg) | Darshanavenugopal | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Durgiana Temple | [Many of the locals we had spoken to were delighted that the Govt has sanctioned funds for renovation of this temple (38049489065).jpg](https://commons.wikimedia.org/wiki/File:Many_of_the_locals_we_had_spoken_to_were_delighted_that_the_Govt_has_sanctioned_funds_for_renovation_of_this_temple_%2838049489065%29.jpg) | shankar s. from Dubai, united arab emirates | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| City Palace, Jaipur | [Chandra Mahal, City Palace, Jaipur, 20191218 0951 9043.jpg](https://commons.wikimedia.org/wiki/File:Chandra_Mahal,_City_Palace,_Jaipur,_20191218_0951_9043.jpg) | Jakub Hałun | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Albert Hall Museum | [Albert Hall ( Jaipur ).jpg](https://commons.wikimedia.org/wiki/File:Albert_Hall_%28_Jaipur_%29.jpg) | Ajit Kumar Majhi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Gobindgarh Fort | [Gobindgarh fort, Amritsar, Punjab, India.jpg](https://commons.wikimedia.org/wiki/File:Gobindgarh_fort,_Amritsar,_Punjab,_India.jpg) | Harvinder Chandigarh | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Partition Museum | [Amritsar 9125.jpg](https://commons.wikimedia.org/wiki/File:Amritsar_9125.jpg) | Vengolis | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Ooty | [Ooty lake.jpg](https://commons.wikimedia.org/wiki/File:Ooty_lake.jpg) | Vinayaraj | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Marina Beach | [Chennai - bird's-eye view.jpg](https://commons.wikimedia.org/wiki/File:Chennai_-_bird%27s-eye_view.jpg) | SlowPhoton | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Munnar | [Munnar Overview.jpg](https://commons.wikimedia.org/wiki/File:Munnar_Overview.jpg) | Kondephy | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Hampi | [Wide angle of Galigopuram of Virupaksha Temple, Hampi (04) (cropped).jpg](https://commons.wikimedia.org/wiki/File:Wide_angle_of_Galigopuram_of_Virupaksha_Temple,_Hampi_%2804%29_%28cropped%29.jpg) | iMahesh | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Salar Jung Museum | [Salar Jung Museum, Hyderabad, India.jpg](https://commons.wikimedia.org/wiki/File:Salar_Jung_Museum,_Hyderabad,_India.jpg) | Omer123hussain | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Lalbagh Botanical Garden | [Indian Independence day celebration 216th flower show 2024, Lalbagh, Bangalore 35.jpg](https://commons.wikimedia.org/wiki/File:Indian_Independence_day_celebration_216th_flower_show_2024,_Lalbagh,_Bangalore_35.jpg) | Gpkp | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Jog Falls | [Jog Falls 05092016.jpg](https://commons.wikimedia.org/wiki/File:Jog_Falls_05092016.jpg) | Nikhilb239 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| Mehrangarh Fort | [Mehrangarh Fort sanhita.jpg](https://commons.wikimedia.org/wiki/File:Mehrangarh_Fort_sanhita.jpg) | Sanhitasinha | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Vembanad Lake | [Kumarkom.jpg](https://commons.wikimedia.org/wiki/File:Kumarkom.jpg) | Jigyasu | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Ramoji Film City | [Ramoji Film City.jpg](https://commons.wikimedia.org/wiki/File:Ramoji_Film_City.jpg) | Shillika | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Golconda Fort | [Golconda Fort 005.jpg](https://commons.wikimedia.org/wiki/File:Golconda_Fort_005.jpg) | Bernard Gagnon | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Dudhsagar Falls | [Doodhsagar Fall.jpg](https://commons.wikimedia.org/wiki/File:Doodhsagar_Fall.jpg) | Hsp wiki | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Araku Valley | [Araku-valley.jpg](https://commons.wikimedia.org/wiki/File:Araku-valley.jpg) | Eswararaokenguva | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Palolem Beach | [Palolem Beach, South Goa.jpg](https://commons.wikimedia.org/wiki/File:Palolem_Beach,_South_Goa.jpg) | iMahesh | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Eravikulam National Park | [Eravikulam National Park (49444006652).jpg](https://commons.wikimedia.org/wiki/File:Eravikulam_National_Park_%2849444006652%29.jpg) | Mike Prince from Bangalore, India | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| Nandi Hills | [Sunrise at Nandi Hills.jpg](https://commons.wikimedia.org/wiki/File:Sunrise_at_Nandi_Hills.jpg) | JzG | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Borra Caves | [Borra caves, Viskhapatnam.jpg](https://commons.wikimedia.org/wiki/File:Borra_caves,_Viskhapatnam.jpg) | Apy Seth | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Athirappilly Falls | [The View of the Athirapally Falls during the onset of Monsoon.jpg](https://commons.wikimedia.org/wiki/File:The_View_of_the_Athirapally_Falls_during_the_onset_of_Monsoon.jpg) | Jan Joseph George | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Venkateswara Temple, Tirumala | [Tirumala 090615.jpg](https://commons.wikimedia.org/wiki/File:Tirumala_090615.jpg) | Nikhilb239 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Brihadisvara Temple | [Brihadisvara Temple during Maha Shivaratri-WUS03611 (edit).jpg](https://commons.wikimedia.org/wiki/File:Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg) | Original: Rainer Halama Derivative work: UnpetitproleX | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Varkala Beach | [Varkala beach from above.jpg](https://commons.wikimedia.org/wiki/File:Varkala_beach_from_above.jpg) | Kondephy | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Hussain Sagar | [Aerial view of Hussain Sagar from Bansalipet.jpg](https://commons.wikimedia.org/wiki/File:Aerial_view_of_Hussain_Sagar_from_Bansalipet.jpg) | iMahesh | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Shore Temple | [Shore Temple -Mamallapuram -Tamil Nadu -N-TN-C55.jpg](https://commons.wikimedia.org/wiki/File:Shore_Temple_-Mamallapuram_-Tamil_Nadu_-N-TN-C55.jpg) | Swarna1311 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Nalanda Mahavihara | [Temple No.- 3, Nalanda Archaeological Site.jpg](https://commons.wikimedia.org/wiki/File:Temple_No.-_3,_Nalanda_Archaeological_Site.jpg) | Odantapuribs | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Sarnath | [Ancient Buddhist monasteries near Dhamekh Stupa Monument Site, Sarnath.jpg](https://commons.wikimedia.org/wiki/File:Ancient_Buddhist_monasteries_near_Dhamekh_Stupa_Monument_Site,_Sarnath.jpg) | Yusuke Kawasaki | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| Indian Museum | [Indian Museum, Courtyard, Kolkata, India.jpg](https://commons.wikimedia.org/wiki/File:Indian_Museum,_Courtyard,_Kolkata,_India.jpg) | © Vyacheslav Argenberg | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| Kaziranga National Park | [Beauty of Kaziranga National Park.jpg](https://commons.wikimedia.org/wiki/File:Beauty_of_Kaziranga_National_Park.jpg) | Diganta Talukdar | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Bhimbetka rock shelters | [Rock Shelter 8, Bhimbetka 02.jpg](https://commons.wikimedia.org/wiki/File:Rock_Shelter_8,_Bhimbetka_02.jpg) | Bernard Gagnon | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Somnath Temple | [Somanath mandir (cropped).jpg](https://commons.wikimedia.org/wiki/File:Somanath_mandir_%28cropped%29.jpg) | B. SurajPatro1997 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Chilika Lake | [Birds eyeview of Chilika Lake.jpg](https://commons.wikimedia.org/wiki/File:Birds_eyeview_of_Chilika_Lake.jpg) | Government of Odisha | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| Sabarmati Ashram | [GANDHI ASHRAM 03.jpg](https://commons.wikimedia.org/wiki/File:GANDHI_ASHRAM_03.jpg) | Umar | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Gir National Park | [Gir lion-Gir forest,junagadh,gujarat,india.jpeg](https://commons.wikimedia.org/wiki/File:Gir_lion-Gir_forest,junagadh,gujarat,india.jpeg) | Mayankvagadiya | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Howrah Bridge | [Howrah bridge at night.jpg](https://commons.wikimedia.org/wiki/File:Howrah_bridge_at_night.jpg) | Apoorva Karlekar | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Kanha Tiger Reserve | [Tiger Kanha National Park.jpg](https://commons.wikimedia.org/wiki/File:Tiger_Kanha_National_Park.jpg) | Davidvraju | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Ranthambore National Park | [Ranthambore National Park.JPG](https://commons.wikimedia.org/wiki/File:Ranthambore_National_Park.JPG) | THerrington | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Gwalior Fort | [Gwalior Fort front.jpg](https://commons.wikimedia.org/wiki/File:Gwalior_Fort_front.jpg) | Anuppyr007 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Nandankanan Zoological Park | [Nandankanan, Bhubaneswar, Odisha.jpg](https://commons.wikimedia.org/wiki/File:Nandankanan,_Bhubaneswar,_Odisha.jpg) | Abhas Kumar Kheti | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Lake Pichola | [Udaipur Lake India.JPG](https://commons.wikimedia.org/wiki/File:Udaipur_Lake_India.JPG) | Uri Sittan Tripo | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Rani ki Vav | [Rani ki vav 02.jpg](https://commons.wikimedia.org/wiki/File:Rani_ki_vav_02.jpg) | Bernard Gagnon | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Dwarkadhish Temple | [Dwarakadheesh Temple, 2014.jpg](https://commons.wikimedia.org/wiki/File:Dwarakadheesh_Temple,_2014.jpg) | Vishnupranay.k | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Dashashwamedh Ghat | [Dasaswamedh ghat-varanasi india-andres larin.jpg](https://commons.wikimedia.org/wiki/File:Dasaswamedh_ghat-varanasi_india-andres_larin.jpg) | Saaremees | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Hundru Falls | [Hundru Falls, Jharkhand, India 4.jpg](https://commons.wikimedia.org/wiki/File:Hundru_Falls,_Jharkhand,_India_4.jpg) | Kingshuk Mondal | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| Surya Temple, Ranchi | [SunTemple Ranchi.png](https://commons.wikimedia.org/wiki/File:SunTemple_Ranchi.png) | Globaldesi007 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Jim Corbett National Park | [Bengal-Tiger Corbett Uttarakhand Dec-2013.jpg](https://commons.wikimedia.org/wiki/File:Bengal-Tiger_Corbett_Uttarakhand_Dec-2013.jpg) | Soumyajit Nandy | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Loktak Lake | [The Loktak Lake.jpg](https://commons.wikimedia.org/wiki/File:The_Loktak_Lake.jpg) | Sudiptorana | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Valley of Flowers National Park | [Valley of flowers national park, Uttarakhand, India 03 (edit).jpg](https://commons.wikimedia.org/wiki/File:Valley_of_flowers_national_park,_Uttarakhand,_India_03_%28edit%29.jpg) | Original: Rohit Sharma Derivative work: UnpetitproleX | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Rohtang Pass | [Kullu Valley from Rohtang Pass, India.jpg](https://commons.wikimedia.org/wiki/File:Kullu_Valley_from_Rohtang_Pass,_India.jpg) | © Vyacheslav Argenberg | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| Rumtek Monastery | [Rumtek Monastery alias Dharma Chakra Centre near Gangtok, East Sikkim 09.jpg](https://commons.wikimedia.org/wiki/File:Rumtek_Monastery_alias_Dharma_Chakra_Centre_near_Gangtok,_East_Sikkim_09.jpg) | Anjan Kumar Kundu | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| Lake Tsomgo | [Tsongmo Lake or Changu Lake - East Sikkim.jpg](https://commons.wikimedia.org/wiki/File:Tsongmo_Lake_or_Changu_Lake_-_East_Sikkim.jpg) | Indrajit Das | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| Kamakhya Temple | [Kamakhya Temple - DEV 8829.jpg](https://commons.wikimedia.org/wiki/File:Kamakhya_Temple_-_DEV_8829.jpg) | Devkmaravi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Dal Lake | [Dal Lake Hazratbal Srinagar.jpg](https://commons.wikimedia.org/wiki/File:Dal_Lake_Hazratbal_Srinagar.jpg) | Suhail Skindar Sofi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Sukhna Lake | [Sukhna Lake Chandigarh India.jpg](https://commons.wikimedia.org/wiki/File:Sukhna_Lake_Chandigarh_India.jpg) | Unpetitprole | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Shalimar Bagh, Srinagar | [Shalimar Bagh 1.jpg](https://commons.wikimedia.org/wiki/File:Shalimar_Bagh_1.jpg) | ANSAR AHMAD | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Sultanpur National Park | [Sultanpur Bird Sanctuary, Gurgaon.jpg](https://commons.wikimedia.org/wiki/File:Sultanpur_Bird_Sanctuary,_Gurgaon.jpg) | Vishalbhatia93 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| The Ridge, Shimla | [The Ridge Shimla 5.jpg](https://commons.wikimedia.org/wiki/File:The_Ridge_Shimla_5.jpg) | Virusism | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Umananda Temple | [Chandrasekhar Temple, Umananda.jpg](https://commons.wikimedia.org/wiki/File:Chandrasekhar_Temple,_Umananda.jpg) | Extreminatethejuice | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Ujjayanta Palace | [Ujjayanta palace Tripura State Museum Agartala India.jpg](https://commons.wikimedia.org/wiki/File:Ujjayanta_palace_Tripura_State_Museum_Agartala_India.jpg) | Sharada Prasad CS | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| Thikse Monastery | [Thikse Monastery .jpg](https://commons.wikimedia.org/wiki/File:Thikse_Monastery_.jpg) | Aksveer | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Nohkalikai Falls | [NohKaLikai Falls V2 Wiki.jpg](https://commons.wikimedia.org/wiki/File:NohKaLikai_Falls_V2_Wiki.jpg) | Vikramjit Kakati | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Dzukou Valley | [Breathtaking beauty of Dzukou Valley in Manipur-Nagaland border (edit).jpg](https://commons.wikimedia.org/wiki/File:Breathtaking_beauty_of_Dzukou_Valley_in_Manipur-Nagaland_border_%28edit%29.jpg) | Original: Samudra Bikash Hazarika Derivative work: UnpetitproleX | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Nainital Lake | [The Boat and The Lake.jpg](https://commons.wikimedia.org/wiki/File:The_Boat_and_The_Lake.jpg) | Incorelabs | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Tawang Monastery | [TawangMonastery.jpg](https://commons.wikimedia.org/wiki/File:TawangMonastery.jpg) | Rumelade | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Rock Garden of Chandigarh | [Chandigarh Rock Garden 4.jpg](https://commons.wikimedia.org/wiki/File:Chandigarh_Rock_Garden_4.jpg) | Ijon | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Shanti Stupa, Ladakh | [Leh, Shanti Stupa, Ladakh, India.jpg](https://commons.wikimedia.org/wiki/File:Leh,_Shanti_Stupa,_Ladakh,_India.jpg) | © Vyacheslav Argenberg | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| Vantawng Falls | [Vantawng Falls in 1990s.jpg](https://commons.wikimedia.org/wiki/File:Vantawng_Falls_in_1990s.jpg) | Georgeluvpotato | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Kohima War Cemetery | [Cemetery with kohima.jpeg](https://commons.wikimedia.org/wiki/File:Cemetery_with_kohima.jpeg) | PP Yoonus | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Elephant Falls | [Elephant Falls Meghalaya.jpg](https://commons.wikimedia.org/wiki/File:Elephant_Falls_Meghalaya.jpg) | Ishita Singh 015 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Cellular Jail | [Front View of Cellular Jail, Port Blair.JPG](https://commons.wikimedia.org/wiki/File:Front_View_of_Cellular_Jail,_Port_Blair.JPG) | Jomesh | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| Swaraj Dweep (Havelock Island) | [Havelock, Andaman & Nicobar Islands.JPG](https://commons.wikimedia.org/wiki/File:Havelock,_Andaman_%26_Nicobar_Islands.JPG) | Dr. K. Vedhagiri | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Agatti Island | [Agatti Island, Lakshadweep, India 20160325- DSC1718.jpg](https://commons.wikimedia.org/wiki/File:Agatti_Island,_Lakshadweep,_India_20160325-_DSC1718.jpg) | The.chhayachitrakar | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Diu Fort | [Diu,Gujarat,India (37).jpg](https://commons.wikimedia.org/wiki/File:Diu,Gujarat,India_%2837%29.jpg) | Srinath G M | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| Promenade Beach | [Pondicherry-Rock beach aerial view.jpg](https://commons.wikimedia.org/wiki/File:Pondicherry-Rock_beach_aerial_view.jpg) | Karthik Easvur | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
