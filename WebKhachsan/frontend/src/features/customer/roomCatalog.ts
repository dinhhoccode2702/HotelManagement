import type { RoomTypeId } from '../../shared/types/rms';

export interface RoomHighlight {
  icon: 'view' | 'craft' | 'connect';
  title: string;
  desc: string;
}

export interface RoomAmenityGroups {
  furniture: string[];
  drinks: string[];
  bathroom: string[];
  tech: string[];
}

export interface RoomDetailSpec {
  id: RoomTypeId;
  title: string;
  subtitle: string;
  description: string;
  shortExcerpt: string;
  area: string;
  capacity: string;
  bed: string;
  view: string;
  tags: [string, string];
  primaryImage: string;
  galleryImages: string[];
  highlights: [RoomHighlight, RoomHighlight, RoomHighlight];
  amenities: RoomAmenityGroups;
}

const LISBON_ROOMS: RoomDetailSpec[] = [
  {
    id: 'superior',
    title: 'Phòng Superior Phố Cổ Baixa',
    subtitle: 'Nét thanh lịch Bồ Đào Nha với tường gạch men Azulejo và mái ngói đỏ Baixa.',
    description:
      'Lấy cảm hứng từ khu phố cổ Baixa Pombalina thế kỷ XVIII, phòng Superior kết hợp mảng tường gốm Azulejo xanh lam vẽ tay cùng khung cửa sổ Pháp đón nắng chiều Lisbon dịu nhẹ.',
    shortExcerpt:
      'Không gian gọn gàng mang dấu ấn gốm men Azulejo và tầm nhìn ra khu mái ngói đỏ Baixa cổ kính.',
    area: '28 m²',
    capacity: '2 khách',
    bed: '1 giường đôi Queen hoặc 2 giường đơn',
    view: 'Hướng phố cổ Baixa & mái ngói đỏ',
    tags: ['Gốm men Azulejo', 'Cửa sổ Pháp'],
    primaryImage: '/rooms/lisbon-superior.jpg',
    galleryImages: ['/rooms/lisbon-superior.jpg', '/rooms/lisbon-deluxe.jpg', '/rooms/lisbon-suite.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Mái ngói Baixa',
        desc: 'Khung cửa sổ cao mở ra nhịp sống khu phố cổ Lisbon rực nắng.',
      },
      {
        icon: 'craft',
        title: 'Nghệ thuật Azulejo',
        desc: 'Họa tiết gốm xanh trắng truyền thống Bồ Đào Nha chế tác thủ công.',
      },
      {
        icon: 'connect',
        title: 'Tiện nghi hiện đại',
        desc: 'Wifi tốc độ cao, TV thông minh và bàn làm việc gỗ sồi châu Âu.',
      },
    ],
    amenities: {
      furniture: ['Điều hòa hai chiều', 'Tủ quần áo gỗ sồi', 'Cửa sổ cách âm 2 lớp'],
      drinks: ['Máy pha espresso Delta', 'Trà thảo mộc Lisbon', 'Minibar chọn lọc'],
      bathroom: ['Máy sấy tóc', 'Mỹ phẩm olive Bồ Đào Nha', 'Vòi sen mưa nóng lạnh'],
      tech: ['Wifi miễn phí', 'TV truyền hình cáp', 'Điện thoại bàn', 'Két sắt điện tử'],
    },
  },
  {
    id: 'deluxe',
    title: 'Phòng Deluxe Hướng Sông Tagus',
    subtitle: 'Ban công sắt uốn cổ điển đón hoàng hôn vàng rực trên dòng sông Tagus.',
    description:
      'Sở hữu cửa vòm Pombaline cao rộng dẫn ra ban công sắt rèn riêng tư, phòng Deluxe mở ra toàn cảnh sông Tagus lấp lánh và những con dốc lát đá cuội đặc trưng của Lisbon.',
    shortExcerpt:
      'Sàn gỗ sồi xương cá cùng ban công sắt rèn cổ điển hướng thẳng ra dòng sông Tagus thơ mộng.',
    area: '38 m²',
    capacity: '2 người lớn, 1 trẻ em',
    bed: '1 giường King hoặc 2 giường đơn cỡ lớn',
    view: 'Hướng sông Tagus & cầu 25 de Abril',
    tags: ['Ban công hướng sông', 'Sàn gỗ xương cá'],
    primaryImage: '/rooms/lisbon-deluxe.jpg',
    galleryImages: ['/rooms/lisbon-deluxe.jpg', '/rooms/lisbon-suite.jpg', '/rooms/lisbon-superior.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Hoàng hôn sông Tagus',
        desc: 'Ban công riêng lý tưởng để thưởng thức vang Porto khi nắng chiều buông.',
      },
      {
        icon: 'craft',
        title: 'Kiến trúc Pombaline',
        desc: 'Trần cao thoáng với sàn gỗ xương cá ấm áp và đèn đồng cổ điển.',
      },
      {
        icon: 'connect',
        title: 'Không gian thư giãn',
        desc: 'Ghế bành đọc sách cạnh cửa vòm cùng hệ thống âm thanh Bluetooth.',
      },
    ],
    amenities: {
      furniture: ['Ban công sắt rèn riêng', 'Ghế đọc sách vải lanh', 'Bàn trà đá cẩm thạch'],
      drinks: ['Rượu vang chào mừng', 'Máy pha cà phê viên nén', 'Nước khoáng thủ đô'],
      bathroom: ['Bồn tắm đứng kính', 'Áo choàng tắm cotton Ai Cập', 'Gương trang điểm đèn LED'],
      tech: ['Wifi tốc độ cao', 'Loa Bluetooth', 'TV 4K', 'Két sắt laptop'],
    },
  },
  {
    id: 'suite',
    title: 'Suite Hoàng Gia Alfama Panorama',
    subtitle: 'Phòng khách riêng sang trọng với tầm nhìn toàn cảnh đồi Alfama và bến cảng.',
    description:
      'Lấy cảm hứng từ dinh thự quý tộc Bồ Đào Nha, Royal Alfama Suite tách biệt hoàn toàn phòng khách tiếp tân và phòng ngủ chính, mang lại sự riêng tư tuyệt đối giữa lòng Lisbon.',
    shortExcerpt:
      'Trần vòm thạch cao cổ điển, phòng khách riêng biệt và cửa kính panorama ôm trọn đồi Alfama.',
    area: '58 m²',
    capacity: '3 người lớn hoặc gia đình nhỏ',
    bed: '1 giường Super King sang trọng',
    view: 'Toàn cảnh đồi Alfama & sông Tagus 180°',
    tags: ['Phòng khách riêng', 'Tầm nhìn 180°'],
    primaryImage: '/rooms/lisbon-suite.jpg',
    galleryImages: ['/rooms/lisbon-suite.jpg', '/rooms/lisbon-deluxe.jpg', '/rooms/lisbon-superior.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Góc nhìn di sản 180°',
        desc: 'Ôm trọn lâu đài São Jorge, đồi Alfama và dòng sông Tagus hùng vĩ.',
      },
      {
        icon: 'craft',
        title: 'Nội thất quý tộc',
        desc: 'Tủ gỗ chạm khắc thủ công, sofa nhung châu Âu và đèn chùm đồng thau.',
      },
      {
        icon: 'connect',
        title: 'Đặc quyền thượng lưu',
        desc: 'Hỗ trợ nhận phòng riêng và trà chiều Bồ Đào Nha mỗi ngày.',
      },
    ],
    amenities: {
      furniture: ['Phòng khách tiếp tân riêng', 'Bàn ăn & bàn làm việc lớn', 'Tủ thay đồ walk-in'],
      drinks: ['Quầy pha chế rượu vang', 'Trà chiều Pastéis de Nata', 'Minibar cao cấp miễn phí'],
      bathroom: ['Bồn tắm đá cẩm thạch ngâm mình', 'Bồn rửa đôi', 'Bộ chăm sóc da hữu cơ'],
      tech: ['Wifi ưu tiên riêng', 'Smart TV 55 inch', 'Dịch vụ Butler 24/7', 'Két sắt cỡ lớn'],
    },
  },
];

const DANANG_ROOMS: RoomDetailSpec[] = [
  {
    id: 'superior',
    title: 'Phòng Superior Vườn Dừa Nhiệt Đới',
    subtitle: 'Không gian mộc mạc với nội thất mây tre đan mở ra khu vườn dừa xanh mát.',
    description:
      'Nằm giữa tán dừa rì rào gió biển Đà Nẵng, phòng Superior sử dụng gỗ tếch tự nhiên và mây tre thủ công miền Trung, mang lại cảm giác bình yên, thoáng đãng ngay từ bước chân đầu tiên.',
    shortExcerpt:
      'Nội thất gỗ tếch và mây tre đan bản địa cùng hiên riêng hướng thẳng khu vườn dừa nhiệt đới.',
    area: '32 m²',
    capacity: '2 khách',
    bed: '1 giường đôi Queen hoặc 2 giường đơn',
    view: 'Hướng vườn dừa & thảm cỏ nhiệt đới',
    tags: ['Hiên vườn riêng', 'Mây tre thủ công'],
    primaryImage: '/rooms/danang-superior.jpg',
    galleryImages: ['/rooms/danang-superior.jpg', '/rooms/danang-deluxe.jpg', '/rooms/danang-suite.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Vườn dừa xanh mát',
        desc: 'Hiên gỗ rộng mở ra không gian vườn nhiệt đới ngập tràn tiếng chim.',
      },
      {
        icon: 'craft',
        title: 'Chất liệu bản địa',
        desc: 'Gỗ tếch, mây đan và vải lanh tự nhiên thấm hút dịu nhẹ khí hậu biển.',
      },
      {
        icon: 'connect',
        title: 'Nghỉ dưỡng trọn vẹn',
        desc: 'Trang bị đầy đủ Wifi, TV cáp và góc bàn trà thư giãn mỗi sáng.',
      },
    ],
    amenities: {
      furniture: ['Điều hòa âm trần êm ái', 'Ghế mây thư giãn ngoài hiên', 'Tủ gỗ tếch rộng'],
      drinks: ['Trà sen & cà phê phin Việt Nam', 'Ấm đun siêu tốc', 'Minibar đồ uống lạnh'],
      bathroom: ['Vòi sen đứng áp lực cao', 'Đồ vệ sinh thảo mộc sả chanh', 'Máy sấy tóc'],
      tech: ['Wifi miễn phí toàn khu', 'TV truyền hình cáp', 'Điện thoại nội bộ', 'Két sắt an toàn'],
    },
  },
  {
    id: 'deluxe',
    title: 'Phòng Deluxe Hướng Biển Mỹ Khê',
    subtitle: 'Cửa kính chạm trần thu trọn bình minh rực rỡ trên bãi biển Mỹ Khê.',
    description:
      'Thiết kế hướng biển hoàn toàn với hệ cửa kính trượt toàn phần dẫn ra ban công lộng gió, phòng Deluxe giúp bạn đón từng con sóng xanh biếc và ánh nắng sớm mai của vịnh Đà Nẵng.',
    shortExcerpt:
      'Ban công đón gió biển Mỹ Khê cùng đèn lồng mây Hội An dịu ấm và giường cỡ lớn.',
    area: '42 m²',
    capacity: '2 người lớn, 1 trẻ em',
    bed: '1 giường King hoặc 2 giường đôi',
    view: 'Trực diện biển Mỹ Khê & bán đảo Sơn Trà',
    tags: ['Trực diện biển', 'Ban công lộng gió'],
    primaryImage: '/rooms/danang-deluxe.jpg',
    galleryImages: ['/rooms/danang-deluxe.jpg', '/rooms/danang-suite.jpg', '/rooms/danang-superior.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Bình minh Mỹ Khê',
        desc: 'Ngắm mặt trời mọc ngay từ giường ngủ với tầm nhìn biển không giới hạn.',
      },
      {
        icon: 'craft',
        title: 'Ánh sáng Hội An',
        desc: 'Đèn lồng thủ công kết hợp đá tự nhiên Ngũ Hành Sơn mát lạnh.',
      },
      {
        icon: 'connect',
        title: 'Tiện ích giải trí',
        desc: 'Smart TV kết nối không dây, bàn trang điểm và bộ đồ đi biển sẵn sàng.',
      },
    ],
    amenities: {
      furniture: ['Ban công hướng biển có ghế nằm', 'Túi cói & dép đi biển', 'Bàn làm việc gỗ tự nhiên'],
      drinks: ['Trái cây nhiệt đới chào mừng', 'Cà phê rang xay Đà Nẵng', 'Minibar đầy đủ'],
      bathroom: ['Bồn tắm ngắm biển bán mở', 'Muối tắm khoáng biển', 'Áo choàng lụa nhẹ'],
      tech: ['Wifi tốc độ cao', 'Smart TV 50 inch', 'Loa không dây', 'Két sắt điện tử'],
    },
  },
  {
    id: 'suite',
    title: 'Oceanfront Villa Suite Sơn Trà',
    subtitle: 'Biệt thự hồ bơi vô cực riêng tư cùng ánh đèn lồng Hội An bên sườn biển Sơn Trà.',
    description:
      'Tuyệt tác nghỉ dưỡng riêng tư bậc nhất trên bán đảo Sơn Trà, kết hợp pavilion gỗ mở ra hồ bơi vô cực riêng, bồn tắm đá nguyên khối và góc lounge ngắm vịnh biển lung linh lúc hoàng hôn.',
    shortExcerpt:
      'Hồ bơi vô cực riêng tư, pavilion gỗ hướng vịnh Sơn Trà và bồn tắm đá ngoài trời lãng mạn.',
    area: '85 m²',
    capacity: '4 khách',
    bed: '1 giường Super King + Sofa giường phòng khách',
    view: 'Toàn cảnh vịnh biển Sơn Trà & hồ bơi riêng',
    tags: ['Hồ bơi riêng', 'Đèn lồng Hội An'],
    primaryImage: '/rooms/danang-suite.jpg',
    galleryImages: ['/rooms/danang-suite.jpg', '/rooms/danang-deluxe.jpg', '/rooms/danang-superior.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Hồ bơi vô cực riêng',
        desc: 'Sàn gỗ tếch nối liền mặt nước xanh ngọc hướng ra đại dương bao la.',
      },
      {
        icon: 'craft',
        title: 'Kiến trúc Pavilion',
        desc: 'Mái gỗ truyền thống miền Trung thắp sáng bằng đèn lồng lụa Hội An.',
      },
      {
        icon: 'connect',
        title: 'Dịch vụ Villa riêng',
        desc: 'Phục vụ bữa sáng nổi tại hồ bơi và xe điện đưa đón riêng 24/7.',
      },
    ],
    amenities: {
      furniture: ['Hồ bơi riêng & sàn tắm nắng', 'Phòng khách mở gió biển', 'Daybed thư giãn'],
      drinks: ['Bữa sáng nổi tại hồ bơi', 'Rượu vang & cocktail theo yêu cầu', 'Trà chiều thượng hạng'],
      bathroom: ['Bồn tắm đá ngoài trời', 'Phòng tắm hơi thảo dược', 'Vòi sen đôi trong/ngoài trời'],
      tech: ['Wifi riêng tốc độ cao', 'Hệ thống âm thanh Bose', 'Smart TV 65 inch', 'Quản gia riêng'],
    },
  },
];

const HANOI_ROOMS: RoomDetailSpec[] = [
  {
    id: 'superior',
    title: 'Phòng Superior Phố Cổ Hoàn Kiếm',
    subtitle: 'Dấu ấn Đông Dương thanh lịch với cửa chớp gỗ xanh và gạch bông cổ Hà Nội.',
    description:
      'Nằm cạnh khu phố cổ ngàn năm văn hiến, phòng Superior tái hiện tinh thần Hà Nội xưa qua nền gạch bông thủ công, cửa chớp gỗ sơn xanh rêu và ánh đèn bàn đồng ấm áp cho những chuyến công tác hay dạo chơi.',
    shortExcerpt:
      'Cửa chớp gỗ kiểu Pháp, nền gạch bông truyền thống và bàn làm việc yên tĩnh giữa lòng Hoàn Kiếm.',
    area: '26 m²',
    capacity: '2 khách',
    bed: '1 giường Queen hoặc 2 giường đơn',
    view: 'Hướng phố cổ rợp bóng sấu xanh',
    tags: ['Phong cách Đông Dương', 'Yên tĩnh công tác'],
    primaryImage: '/rooms/hanoi-superior.jpg',
    galleryImages: ['/rooms/hanoi-superior.jpg', '/rooms/hanoi-deluxe.jpg', '/rooms/hanoi-suite.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Phố cổ rợp bóng cây',
        desc: 'Khung cửa chớp gỗ mở ra không gian yên bình của những con phố Hà Thành.',
      },
      {
        icon: 'craft',
        title: 'Gạch bông & gỗ gụ',
        desc: 'Họa tiết Đông Dương tinh tế kết hợp ánh sáng vàng dịu ấm cúng.',
      },
      {
        icon: 'connect',
        title: 'Chuẩn doanh nhân',
        desc: 'Wifi ổn định, bàn làm việc công thái học và ổ cắm đa năng quốc tế.',
      },
    ],
    amenities: {
      furniture: ['Bàn làm việc chuyên dụng', 'Cửa chớp gỗ cách âm', 'Tủ áo gỗ tối màu'],
      drinks: ['Trà sen Tây Hồ miễn phí', 'Cà phê phin Hà Nội', 'Ấm siêu tốc & minibar'],
      bathroom: ['Vòi sen nóng lạnh tức thì', 'Máy sấy tóc', 'Đồ dùng cá nhân cao cấp'],
      tech: ['Wifi băng thông cao', 'TV cáp HD', 'Điện thoại bàn', 'Két sắt laptop'],
    },
  },
  {
    id: 'deluxe',
    title: 'Phòng Deluxe Di Sản Đông Dương',
    subtitle: 'Sàn gỗ hương xương cá và tranh sơn mài Việt Nam đậm chất nghệ thuật Hà Thành.',
    description:
      'Kết hợp hài hòa giữa kiến trúc Pháp cổ điển và thủ công mỹ nghệ Bắc Bộ, phòng Deluxe trưng bày tranh sơn mài thếp vàng cùng giường gỗ chạm khắc tinh xảo, mang lại trải nghiệm lưu trú giàu bản sắc.',
    shortExcerpt:
      'Sàn gỗ hương xương cá, tranh sơn mài Bắc Bộ và ban công nhìn ra hàng cây cổ thụ Hà Nội.',
    area: '36 m²',
    capacity: '2 người lớn, 1 trẻ em',
    bed: '1 giường King gỗ chạm khắc',
    view: 'Hướng đại lộ cây xanh & mái ngói cổ',
    tags: ['Tranh sơn mài', 'Sàn gỗ xương cá'],
    primaryImage: '/rooms/hanoi-deluxe.jpg',
    galleryImages: ['/rooms/hanoi-deluxe.jpg', '/rooms/hanoi-suite.jpg', '/rooms/hanoi-superior.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Đại lộ di sản',
        desc: 'Ban công thoáng nhìn ra hàng xà cừ cổ thụ và kiến trúc Pháp cổ.',
      },
      {
        icon: 'craft',
        title: 'Sơn mài truyền thống',
        desc: 'Tác phẩm sơn mài thủ công cùng lụa Vạn Phúc tạo điểm nhấn sang trọng.',
      },
      {
        icon: 'connect',
        title: 'Làm việc & nghỉ ngơi',
        desc: 'Khu vực tiếp khách nhỏ với ghế bành lụa và hệ thống chiếu sáng thông minh.',
      },
    ],
    amenities: {
      furniture: ['Ghế tiếp khách bọc lụa', 'Tủ rượu & trà đạo nhỏ', 'Bàn ủi hơi nước cho vest'],
      drinks: ['Bộ ấm chén gốm Bát Tràng', 'Trà ướp sen & ô mai Hà Nội', 'Minibar đa dạng'],
      bathroom: ['Bồn tắm men sứ cổ điển', 'Muối tắm thảo mộc Bắc Bộ', 'Áo choàng cotton dày'],
      tech: ['Wifi riêng tốc độ cao', 'Smart TV 4K', 'Sạc không dây đầu giường', 'Két sắt lớn'],
    },
  },
  {
    id: 'suite',
    title: 'Executive Suite Thăng Long',
    subtitle: 'Không gian tiếp khách chuẩn nguyên thủ với bồn tắm đá cẩm thạch và phòng làm việc riêng.',
    description:
      'Được thiết kế dành riêng cho lãnh đạo doanh nghiệp và khách VIP đến công tác tại Thủ đô, Executive Suite Thăng Long sở hữu phòng họp mini tiếp đối tác, bình gốm hoa sen vẽ tay và phòng tắm đá cẩm thạch đẳng cấp.',
    shortExcerpt:
      'Phòng khách tiếp đối tác riêng biệt, bàn làm việc gỗ tếch và bồn tắm đá cẩm thạch thư giãn.',
    area: '62 m²',
    capacity: '3 người lớn',
    bed: '1 giường Super King sang trọng',
    view: 'Toàn cảnh khu trung tâm Hoàn Kiếm',
    tags: ['Tiếp đối tác VIP', 'Bồn tắm cẩm thạch'],
    primaryImage: '/rooms/hanoi-suite.jpg',
    galleryImages: ['/rooms/hanoi-suite.jpg', '/rooms/hanoi-deluxe.jpg', '/rooms/hanoi-superior.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Trung tâm Thủ đô',
        desc: 'Tầm nhìn cao rộng bao quát khu phố Pháp và trung tâm tài chính.',
      },
      {
        icon: 'craft',
        title: 'Gốm Bát Tràng & gỗ tếch',
        desc: 'Phòng khách bài trí tinh tế giúp tiếp đón đối tác trang trọng ngay tại phòng.',
      },
      {
        icon: 'connect',
        title: 'Đặc quyền Executive',
        desc: 'Miễn phí giặt ủi 2 bộ vest/ngày và ưu tiên sử dụng phòng họp riêng.',
      },
    ],
    amenities: {
      furniture: ['Phòng tiếp khách & bàn họp 4 người', 'Bàn làm việc giám đốc', 'Tủ treo vest riêng'],
      drinks: ['Trà đạo Shan Tuyết cổ thụ', 'Máy pha cà phê espresso', 'Rượu vang nhập khẩu'],
      bathroom: ['Bồn tắm đá cẩm thạch nguyên khối', 'Xông hơi ướt tại phòng', 'Bộ dưỡng da cao cấp'],
      tech: ['Wifi đường truyền riêng', '2 Smart TV 55 inch', 'Máy in/scan theo yêu cầu', 'Hỗ trợ thư ký 24/7'],
    },
  },
];

const SAIGON_ROOMS: RoomDetailSpec[] = [
  {
    id: 'superior',
    title: 'Phòng Superior Boutique Quận 1',
    subtitle: 'Phong cách Art Deco Sài Gòn đương đại với đầu giường gỗ óc chó và đèn đồng.',
    description:
      'Ẩn mình giữa những tán me xanh mướt của Quận 1, phòng Superior Boutique hòa quyện đường nét Art Deco Sài Gòn thập niên 60 với đá terrazzo mài bóng và ánh sáng đồng thau ấm áp.',
    shortExcerpt:
      'Thiết kế Art Deco Quận 1 trẻ trung, đèn đồng uốn cong và cửa sổ nhìn xuống hàng cây xanh mát.',
    area: '27 m²',
    capacity: '2 khách',
    bed: '1 giường Queen êm ái',
    view: 'Hướng hàng me xanh Quận 1',
    tags: ['Art Deco Sài Gòn', 'Trung tâm Quận 1'],
    primaryImage: '/rooms/saigon-superior.jpg',
    galleryImages: ['/rooms/saigon-superior.jpg', '/rooms/saigon-deluxe.jpg', '/rooms/saigon-suite.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Nhịp sống Quận 1',
        desc: 'Cửa sổ rộng nhìn xuống tán cây xanh dịu mát giữa trung tâm sôi động.',
      },
      {
        icon: 'craft',
        title: 'Art Deco tinh gọn',
        desc: 'Gỗ óc chó tạo hình vòm kết hợp đá terrazzo nghệ thuật đặc trưng Sài Thành.',
      },
      {
        icon: 'connect',
        title: 'Kết nối tức thì',
        desc: 'Wifi tốc độ cao, cổng sạc USB-C đầu giường và Smart TV.',
      },
    ],
    amenities: {
      furniture: ['Đèn ngủ đồng thau Art Deco', 'Tủ quần áo mở hiện đại', 'Kính cách âm phố thị'],
      drinks: ['Cà phê sữa đá Sài Gòn đóng chai', 'Trà trái cây nhiệt đới', 'Minibar tiện lợi'],
      bathroom: ['Vòi sen đứng kính cường lực', 'Máy sấy tóc ion âm', 'Mỹ phẩm hương cam bergamot'],
      tech: ['Wifi miễn phí', 'Smart TV 43 inch', 'Cổng sạc nhanh USB-C', 'Két sắt điện tử'],
    },
  },
  {
    id: 'deluxe',
    title: 'Phòng Deluxe Ban Công Sông Sài Gòn',
    subtitle: 'Ban công riêng lộng gió ngắm ánh đèn cầu Thủ Thiêm và dòng sông Sài Gòn về đêm.',
    description:
      'Mang hơi thở phóng khoáng của đô thị phương Nam, phòng Deluxe mở ra ban công riêng hướng sông Sài Gòn, nơi bạn có thể nhâm nhi ly cocktail chiều trong ánh hoàng hôn rực rỡ phía Thủ Thiêm.',
    shortExcerpt:
      'Ban công hướng sông Sài Gòn & cầu Thủ Thiêm lung linh cùng ghế lounge nhung êm ái.',
    area: '38 m²',
    capacity: '2 người lớn, 1 trẻ em',
    bed: '1 giường King cao cấp',
    view: 'Hướng sông Sài Gòn & cầu Thủ Thiêm',
    tags: ['Ban công hướng sông', 'Ngắm cảnh đêm'],
    primaryImage: '/rooms/saigon-deluxe.jpg',
    galleryImages: ['/rooms/saigon-deluxe.jpg', '/rooms/saigon-suite.jpg', '/rooms/saigon-superior.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Sông Sài Gòn về đêm',
        desc: 'Ban công riêng thu trọn ánh đèn du thuyền và cầu dây văng Thủ Thiêm.',
      },
      {
        icon: 'craft',
        title: 'Chất liệu hiện đại',
        desc: 'Ghế lounge nhung phối đồng thau cùng sàn gỗ sồi ấm áp.',
      },
      {
        icon: 'connect',
        title: 'Tiện nghi giải trí',
        desc: 'Loa Marshall kết nối Bluetooth và góc làm việc đầy đủ ánh sáng.',
      },
    ],
    amenities: {
      furniture: ['Ban công riêng có bàn cocktail', 'Ghế lounge nhung thư giãn', 'Gương toàn thân viền đồng'],
      drinks: ['Bộ pha cocktail tại phòng', 'Cà phê rang mộc đặc sản', 'Minibar phong phú'],
      bathroom: ['Bồn tắm nằm sang trọng', 'Vòi sen mưa trần', 'Áo choàng linen cao cấp'],
      tech: ['Wifi tốc độ cao', 'Loa Marshall Bluetooth', 'Smart TV 50 inch', 'Két sắt laptop'],
    },
  },
  {
    id: 'suite',
    title: 'Penthouse Suite Sài Gòn Skyline',
    subtitle: 'Tầng thượng kính 270° ôm trọn Bitexco, Landmark 81 và bầu trời đêm rực rỡ.',
    description:
      'Tọa lạc trên tầng cao nhất của khách sạn Boutique, Penthouse Suite mang đến trải nghiệm thượng lưu hiếm có với vách kính 270°, đảo bar đá cẩm thạch và tầm nhìn xuyên suốt đường chân trời Sài Gòn.',
    shortExcerpt:
      'Vách kính 270° ngắm toàn cảnh Sài Gòn về đêm, quầy bar đá cẩm thạch và phòng ngủ King riêng.',
    area: '76 m²',
    capacity: '4 khách',
    bed: '1 giường Super King + Lounge tiếp khách',
    view: 'Skyline Sài Gòn 270° (Landmark 81 & sông Sài Gòn)',
    tags: ['Kính 270° Skyline', 'Quầy bar đá cẩm thạch'],
    primaryImage: '/rooms/saigon-suite.jpg',
    galleryImages: ['/rooms/saigon-suite.jpg', '/rooms/saigon-deluxe.jpg', '/rooms/saigon-superior.jpg'],
    highlights: [
      {
        icon: 'view',
        title: 'Skyline 270° rực rỡ',
        desc: 'Chiêm ngưỡng trọn vẹn Bitexco, Landmark 81 và sông Sài Gòn lung linh.',
      },
      {
        icon: 'craft',
        title: 'Đảo Bar cẩm thạch',
        desc: 'Không gian tiếp khách & thưởng rượu đẳng cấp ngay trong căn Penthouse.',
      },
      {
        icon: 'connect',
        title: 'Đặc quyền tầng thượng',
        desc: 'Xe đưa đón sân bay riêng và check-out muộn đến 16:00 (tùy tình trạng phòng).',
      },
    ],
    amenities: {
      furniture: ['Phòng khách kính 270°', 'Quầy bar đảo đá cẩm thạch', 'Bàn ăn 4 người sang trọng'],
      drinks: ['Bộ sưu tập rượu vang & Gin thủ công', 'Tủ ướp lạnh rượu vang', 'Cà phê đặc sản mỗi sáng'],
      bathroom: ['Bồn tắm sục ngắm thành phố', 'Bồn rửa đôi đá tự nhiên', 'Bộ mỹ phẩm xa xỉ'],
      tech: ['Wifi riêng băng thông rộng', 'Smart TV OLED 65 inch', 'Âm thanh vòm đa phòng', 'Trợ lý cá nhân 24/7'],
    },
  },
];

const DEFAULT_ROOMS: RoomDetailSpec[] = [
  {
    id: 'superior',
    title: 'Phòng Superior Tiêu Chuẩn',
    subtitle: 'Thiết kế gọn gàng, tinh tế với đầy đủ tiện nghi nghỉ dưỡng hiện đại.',
    description:
      'Không gian lưu trú tiêu chuẩn được bố trí hài hòa, tận dụng ánh sáng tự nhiên cùng nội thất gỗ ấm áp để mang lại giấc ngủ sâu và sự thoải mái trọn vẹn.',
    shortExcerpt: 'Không gian gọn gàng, ánh sáng tự nhiên cùng đầy đủ tiện nghi thiết yếu.',
    area: '28 m²',
    capacity: '2 khách',
    bed: '1 giường đôi hoặc 2 giường đơn',
    view: 'Hướng vườn / cảnh quan nội khu',
    tags: ['Tiêu chuẩn', 'Yên tĩnh'],
    primaryImage: '/rooms/danang-superior.jpg',
    galleryImages: ['/rooms/danang-superior.jpg', '/rooms/lisbon-deluxe.jpg', '/rooms/saigon-suite.jpg'],
    highlights: [
      { icon: 'view', title: 'Ánh sáng tự nhiên', desc: 'Cửa sổ rộng giúp căn phòng luôn thông thoáng dễ chịu.' },
      { icon: 'craft', title: 'Thiết kế tinh gọn', desc: 'Đường nét hiện đại, tối ưu công năng cho mọi chuyến đi.' },
      { icon: 'connect', title: 'Luôn kết nối', desc: 'Wifi miễn phí, truyền hình cáp và bàn làm việc tiện lợi.' },
    ],
    amenities: {
      furniture: ['Điều hòa', 'Tủ quần áo', 'Bàn làm việc'],
      drinks: ['Ấm đun nước', 'Trà & cà phê miễn phí', 'Minibar'],
      bathroom: ['Máy sấy tóc', 'Đồ dùng vệ sinh cá nhân', 'Vòi sen'],
      tech: ['Wifi miễn phí', 'TV truyền hình cáp', 'Điện thoại bàn', 'Két sắt an toàn'],
    },
  },
  {
    id: 'deluxe',
    title: 'Phòng Deluxe Ban Công',
    subtitle: 'Diện tích rộng rãi hơn cùng ban công riêng ngắm cảnh quan thoáng đãng.',
    description:
      'Phòng Deluxe mang đến không gian thư giãn mở rộng với ban công riêng tư, khu vực tiếp khách nhỏ và trang thiết bị nâng cấp cho kỳ nghỉ thêm phần đáng nhớ.',
    shortExcerpt: 'Ban công riêng thoáng đãng cùng nội thất nâng cấp và khu vực ghế thư giãn.',
    area: '38 m²',
    capacity: '2 người lớn, 1 trẻ em',
    bed: '1 giường King hoặc 2 giường đơn',
    view: 'Ban công hướng cảnh quan',
    tags: ['Ban công riêng', 'Không gian rộng'],
    primaryImage: '/rooms/lisbon-deluxe.jpg',
    galleryImages: ['/rooms/lisbon-deluxe.jpg', '/rooms/danang-superior.jpg', '/rooms/saigon-suite.jpg'],
    highlights: [
      { icon: 'view', title: 'Ban công riêng', desc: 'Tận hưởng không khí trong lành và góc nhìn mở mỗi sáng.' },
      { icon: 'craft', title: 'Nội thất nâng cấp', desc: 'Gỗ tự nhiên kết hợp vải bọc cao cấp dịu êm.' },
      { icon: 'connect', title: 'Giải trí đa phương tiện', desc: 'Smart TV kết nối không dây và âm thanh chất lượng cao.' },
    ],
    amenities: {
      furniture: ['Ban công riêng có bàn trà', 'Ghế thư giãn', 'Tủ quần áo lớn'],
      drinks: ['Máy pha cà phê', 'Trà & cà phê miễn phí', 'Minibar đầy đủ'],
      bathroom: ['Bồn tắm hoặc vòi sen mưa', 'Áo choàng tắm', 'Máy sấy tóc'],
      tech: ['Wifi tốc độ cao', 'Smart TV', 'Két sắt điện tử', 'Điện thoại bàn'],
    },
  },
  {
    id: 'suite',
    title: 'Phòng Suite Thượng Hạng',
    subtitle: 'Phòng khách tách biệt cùng đặc quyền dịch vụ cao cấp cho trải nghiệm trọn vẹn.',
    description:
      'Hạng phòng cao cấp nhất với diện tích rộng lớn, tách biệt khu vực tiếp khách sang trọng và phòng ngủ yên tĩnh, phù hợp cho gia đình hoặc khách VIP.',
    shortExcerpt: 'Phòng khách riêng biệt, tầm nhìn toàn cảnh và đặc quyền chăm sóc cao cấp.',
    area: '60 m²',
    capacity: '4 khách',
    bed: '1 giường Super King',
    view: 'Hướng toàn cảnh đẹp nhất khách sạn',
    tags: ['Phòng khách riêng', 'Đặc quyền VIP'],
    primaryImage: '/rooms/saigon-suite.jpg',
    galleryImages: ['/rooms/saigon-suite.jpg', '/rooms/lisbon-deluxe.jpg', '/rooms/danang-superior.jpg'],
    highlights: [
      { icon: 'view', title: 'Tầm nhìn toàn cảnh', desc: 'Vị trí tầng cao mang lại góc ngắm cảnh ấn tượng nhất.' },
      { icon: 'craft', title: 'Phòng khách riêng', desc: 'Không gian tiếp khách, dùng bữa và thư giãn tách biệt.' },
      { icon: 'connect', title: 'Đặc quyền thượng hạng', desc: 'Hỗ trợ ưu tiên và tiện nghi phòng tắm đẳng cấp.' },
    ],
    amenities: {
      furniture: ['Phòng khách riêng', 'Bàn ăn & bàn làm việc', 'Tủ thay đồ'],
      drinks: ['Quầy pha chế mini', 'Trà & cà phê đặc sản', 'Trái cây chào mừng'],
      bathroom: ['Bồn tắm nằm lớn', 'Bồn rửa đôi', 'Bộ chăm sóc cá nhân cao cấp'],
      tech: ['Wifi ưu tiên', 'Smart TV 55 inch', 'Loa không dây', 'Két sắt cỡ lớn'],
    },
  },
];

const HOTEL_ROOMS_MAP: Record<string, RoomDetailSpec[]> = {
  lisbon_city_hotel: LISBON_ROOMS,
  danang_beach_resort: DANANG_ROOMS,
  hanoi_business_hotel: HANOI_ROOMS,
  saigon_boutique_hotel: SAIGON_ROOMS,
};

export function getHotelRooms(datasetId?: string): RoomDetailSpec[] {
  if (datasetId && HOTEL_ROOMS_MAP[datasetId]) {
    return HOTEL_ROOMS_MAP[datasetId];
  }
  return DEFAULT_ROOMS;
}

export function getRoomSpec(
  datasetId: string | undefined,
  roomType: RoomTypeId,
): RoomDetailSpec {
  const rooms = getHotelRooms(datasetId);
  return rooms.find((r) => r.id === roomType) ?? rooms[0];
}
