CREATE INDEX idx_public_posts_order ON posts(board,display_order,id) WHERE deleted_at IS NULL AND approval_status='approved' AND visibility='public';
CREATE INDEX idx_consultation_recent ON form_submissions(form_id,created_at DESC,id,status);
UPDATE site_settings SET setting_value='["dashboard","users","posts","media","settings","modules","audit","forms"]' WHERE setting_key='enabled_modules';
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('info','기본 정보','첫 번째 글의 전화번호, 주소와 안내가 홈페이지 전체에 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('info-phone','info','phone','전화번호','text',1,'[]','','02-000-0000',0,unixepoch()*1000,unixepoch()*1000),
 ('info-address','info','address','주소','text',1,'[]','','',1,unixepoch()*1000,unixepoch()*1000),
 ('info-hours','info','hours','진료시간 안내','text',0,'[]','','',2,unixepoch()*1000,unixepoch()*1000),
 ('info-notice','info','notice','오시는 길 안내','textarea',0,'[]','한 줄에 하나씩 적습니다.','',3,unixepoch()*1000,unixepoch()*1000),
 ('info-business','info','business','사업자 정보','text',0,'[]','','사업자등록번호 000-00-00000',4,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('info','info-1','조립한의원','','<p>조립한의원</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('info-1','info-phone','02-000-0000'),
 ('info-1','info-address','서울특별시 종로구 조립길 27, 2층'),
 ('info-1','info-hours','점심시간은 오후 1시부터 2시까지입니다. 토요일은 점심시간 없이 진료합니다.'),
 ('info-1','info-notice','승강기가 있어 휠체어로 오실 수 있습니다
건물 지하에 1시간 무료로 주차할 수 있습니다'),
 ('info-1','info-business','사업자등록번호 000-00-00000'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='info' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('drawers','증상 서랍','앞의 12개 글이 약장 서랍에 표시됩니다. 제목은 네 글자 이내로 적습니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('drawers-heading','drawers','heading','서랍을 열었을 때 제목','text',1,'[]','','',0,unixepoch()*1000,unixepoch()*1000),
 ('drawers-look','drawers','look','살피는 것','text',0,'[]','','',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers-bring','drawers','bring','가져오시면 좋은 것','text',0,'[]','','',2,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('drawers','drawers-1','잠','잠드는 데 걸리는 시간과 깨는 시각이 사람마다 다릅니다. 하루 습관부터 함께 봅니다.','<p>잠드는 데 걸리는 시간과 깨는 시각이 사람마다 다릅니다. 하루 습관부터 함께 봅니다.</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-2','소화','먹은 양보다 먹는 속도와 시각이 문제일 때도 많습니다. 배를 눌러 불편한 자리를 확인합니다.','<p>먹은 양보다 먹는 속도와 시각이 문제일 때도 많습니다. 배를 눌러 불편한 자리를 확인합니다.</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-3','두통','아픈 자리와 시간대를 먼저 가립니다. 갑자기 생긴 심한 두통은 응급실로 먼저 가 주세요.','<p>아픈 자리와 시간대를 먼저 가립니다. 갑자기 생긴 심한 두통은 응급실로 먼저 가 주세요.</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-4','목·어깨','앉는 자세와 화면 높이를 여쭙고, 목을 돌려 보며 어디에서 걸리는지 확인합니다.','<p>앉는 자세와 화면 높이를 여쭙고, 목을 돌려 보며 어디에서 걸리는지 확인합니다.</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-5','허리','다리까지 저린지, 앉을 때와 걸을 때 중 언제 더 아픈지에 따라 치료가 달라집니다.','<p>다리까지 저린지, 앉을 때와 걸을 때 중 언제 더 아픈지에 따라 치료가 달라집니다.</p>',4,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-6','무릎','계단을 오를 때와 내려올 때 중 언제 아픈지 여쭙고, 부은 곳과 열감을 확인합니다.','<p>계단을 오를 때와 내려올 때 중 언제 아픈지 여쭙고, 부은 곳과 열감을 확인합니다.</p>',5,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-7','생리통','주기와 양, 아픈 날을 함께 봅니다. 산부인과 검사가 먼저 필요하면 안내해 드립니다.','<p>주기와 양, 아픈 날을 함께 봅니다. 산부인과 검사가 먼저 필요하면 안내해 드립니다.</p>',6,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-8','손발','계절과 상관없이 찬지, 색이 변하는지 확인합니다. 피로와 식사량도 함께 여쭙니다.','<p>계절과 상관없이 찬지, 색이 변하는지 확인합니다. 피로와 식사량도 함께 여쭙니다.</p>',7,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-9','땀','잘 때 나는 땀과 낮에 나는 땀을 나누어 봅니다. 드시는 약의 영향도 확인합니다.','<p>잘 때 나는 땀과 낮에 나는 땀을 나누어 봅니다. 드시는 약의 영향도 확인합니다.</p>',8,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-10','코','아침에 심한지, 계절을 타는지 여쭙고 코와 목의 상태를 살핍니다.','<p>아침에 심한지, 계절을 타는지 여쭙고 코와 목의 상태를 살핍니다.</p>',9,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-11','피로','잠, 식사, 일하는 시간을 차례로 봅니다. 다른 병이 의심되면 검사를 먼저 권해 드립니다.','<p>잠, 식사, 일하는 시간을 차례로 봅니다. 다른 병이 의심되면 검사를 먼저 권해 드립니다.</p>',10,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('drawers','drawers-12','산후','회복 정도와 수유 여부에 맞춰 처방합니다. 아이와 함께 오셔도 됩니다.','<p>회복 정도와 수유 여부에 맞춰 처방합니다. 아이와 함께 오셔도 됩니다.</p>',11,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('drawers-1','drawers-heading','잠들기 어렵거나 자주 깹니다'),
 ('drawers-1','drawers-look','잠드는 시각, 카페인, 가슴 두근거림'),
 ('drawers-1','drawers-bring','일주일 동안 잔 시간을 적은 메모'),
 ('drawers-2','drawers-heading','자주 체하고 더부룩합니다'),
 ('drawers-2','drawers-look','식사 시간, 대변, 배의 긴장'),
 ('drawers-2','drawers-bring','최근 위내시경 결과지'),
 ('drawers-3','drawers-heading','머리가 자주 아픕니다'),
 ('drawers-3','drawers-look','아픈 자리, 목의 긴장, 수면'),
 ('drawers-3','drawers-bring','먹고 있는 진통제 이름'),
 ('drawers-4','drawers-heading','목과 어깨가 뭉칩니다'),
 ('drawers-4','drawers-look','움직이는 범위, 팔 저림, 자세'),
 ('drawers-4','drawers-bring','일하는 자리의 사진'),
 ('drawers-5','drawers-heading','허리가 아픕니다'),
 ('drawers-5','drawers-look','다리 저림, 걷는 모습, 허리 움직임'),
 ('drawers-5','drawers-bring','엑스레이나 MRI 자료'),
 ('drawers-6','drawers-heading','무릎이 시큰거립니다'),
 ('drawers-6','drawers-look','붓기, 열감, 허벅지 근육'),
 ('drawers-6','drawers-bring','평소 신는 신발'),
 ('drawers-7','drawers-heading','생리통이 심합니다'),
 ('drawers-7','drawers-look','주기, 통증이 오는 날, 아랫배'),
 ('drawers-7','drawers-bring','최근 석 달의 생리 날짜'),
 ('drawers-8','drawers-heading','손발이 찹니다'),
 ('drawers-8','drawers-look','맥, 체온, 피부색'),
 ('drawers-8','drawers-bring','최근 혈액검사 결과지'),
 ('drawers-9','drawers-heading','땀이 많이 납니다'),
 ('drawers-9','drawers-look','나는 부위, 시각, 체중 변화'),
 ('drawers-9','drawers-bring','먹고 있는 약의 이름'),
 ('drawers-10','drawers-heading','비염과 기침이 오래갑니다'),
 ('drawers-10','drawers-look','콧물 색, 코막힘, 수면'),
 ('drawers-10','drawers-bring','알레르기 검사 결과지'),
 ('drawers-11','drawers-heading','쉬어도 피곤합니다'),
 ('drawers-11','drawers-look','수면 시간, 식사량, 체중 변화'),
 ('drawers-11','drawers-bring','최근 건강검진 결과지'),
 ('drawers-12','drawers-heading','아이를 낳은 뒤입니다'),
 ('drawers-12','drawers-look','관절 통증, 땀, 수유 여부'),
 ('drawers-12','drawers-bring','출산한 병원의 퇴원 기록'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='drawers' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('steps','첫 진료 순서','제목과 요약이 걸리는 시간과 함께 순서대로 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('steps-minutes','steps','minutes','걸리는 시간(분)','number',0,'[]','','10',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('steps','steps-1','문진표 쓰기','드시는 약과 최근 검사 결과를 함께 적습니다.','<p>드시는 약과 최근 검사 결과를 함께 적습니다.</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-2','이야기 듣기','언제부터, 어떨 때 심한지 원장이 직접 여쭙니다.','<p>언제부터, 어떨 때 심한지 원장이 직접 여쭙니다.</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-3','몸 살피기','맥과 혀, 배를 보고 아픈 곳을 눌러 확인합니다.','<p>맥과 혀, 배를 보고 아픈 곳을 눌러 확인합니다.</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-4','침과 뜸','처음이시면 적은 수의 침으로 시작합니다.','<p>처음이시면 적은 수의 침으로 시작합니다.</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-5','계획 정하기','몇 번쯤 오시면 좋을지와 비용을 알려 드립니다.','<p>몇 번쯤 오시면 좋을지와 비용을 알려 드립니다.</p>',4,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('steps-1','steps-minutes','10'),
 ('steps-2','steps-minutes','20'),
 ('steps-3','steps-minutes','10'),
 ('steps-4','steps-minutes','15'),
 ('steps-5','steps-minutes','5'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='steps' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('hours','진료시간','요일마다 글 하나를 사용합니다. 시작과 끝을 비우면 쉬는 날로, 저녁 7시가 넘으면 야간 진료로 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('hours-open','hours','open','시작','text',0,'[]','','9:30',0,unixepoch()*1000,unixepoch()*1000),
 ('hours-close','hours','close','끝','text',0,'[]','','18:30',1,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('hours','hours-1','월요일','','<p>월요일</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('hours','hours-2','화요일','','<p>화요일</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('hours','hours-3','수요일','','<p>수요일</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('hours','hours-4','목요일','','<p>목요일</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('hours','hours-5','금요일','','<p>금요일</p>',4,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('hours','hours-6','토요일','','<p>토요일</p>',5,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('hours','hours-7','일요일','','<p>일요일</p>',6,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('hours-1','hours-open','9:30'),
 ('hours-1','hours-close','18:30'),
 ('hours-2','hours-open','9:30'),
 ('hours-2','hours-close','20:30'),
 ('hours-3','hours-open','9:30'),
 ('hours-3','hours-close','18:30'),
 ('hours-4','hours-open','9:30'),
 ('hours-4','hours-close','20:30'),
 ('hours-5','hours-open','9:30'),
 ('hours-5','hours-close','18:30'),
 ('hours-6','hours-open','9:30'),
 ('hours-6','hours-close','14:00'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='hours' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('costs','비용','제목은 항목 이름, 요약은 조건, 금액 항목은 오른쪽에 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('costs-price','costs','price','금액','text',1,'[]','','10,000원부터',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('costs','costs-1','침 치료','건강보험 적용, 첫 진료 기준','<p>건강보험 적용, 첫 진료 기준</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('costs','costs-2','추나 치료','건강보험 적용, 한 해 20번까지','<p>건강보험 적용, 한 해 20번까지</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('costs','costs-3','약침','','<p>약침</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('costs','costs-4','한약','보름치, 진맥과 상담 포함','<p>보름치, 진맥과 상담 포함</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('costs-1','costs-price','12,000원 안팎'),
 ('costs-2','costs-price','18,000원부터'),
 ('costs-3','costs-price','10,000원부터'),
 ('costs-4','costs-price','180,000원부터'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='costs' AND p.slug=v.slug;
INSERT INTO forms(id,slug,title,description,kind,fields_json,consent_text,enabled,created_at,updated_at) VALUES('consultation','consultation','진료 예약 신청','신청을 보내시면 한의원에서 전화로 시각을 정해 드립니다.','consultation','[{"key":"name","label":"이름","type":"text","required":true},{"key":"phone","label":"전화번호","type":"tel","required":true},{"key":"visit","label":"오신 적이 있나요","type":"select","required":true,"options":["처음입니다","다시 갑니다"]},{"key":"symptom","label":"불편한 곳","type":"select","required":true,"options":["잠","소화","두통","목·어깨","허리","무릎","생리통","피로","그 밖의 증상"]},{"key":"day","label":"원하는 요일","type":"select","required":true,"options":["월요일","화요일","수요일","목요일","금요일","토요일"]},{"key":"half","label":"원하는 시간","type":"select","required":true,"options":["오전","오후","저녁"]},{"key":"message","label":"미리 알려 주실 내용","type":"textarea","required":false}]','이름, 전화번호, 불편한 곳을 포함한 신청 내용을 진료 예약 안내에 사용하는 데 동의합니다.',1,unixepoch()*1000,unixepoch()*1000);
