import 'package:flutter/material.dart';

import 'src/app_services.dart';
import 'src/ui/home_controller.dart';
import 'src/ui/home_screen.dart';
import 'src/ui/theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final controller = await AppServices.createHomeController();
  runApp(SalliAlalNabiApp(controller: controller));
  await controller.load();
}

class SalliAlalNabiApp extends StatelessWidget {
  const SalliAlalNabiApp({super.key, required this.controller});
  final HomeController controller;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Salli Alal Nabi',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      home: HomeScreen(controller: controller),
    );
  }
}
