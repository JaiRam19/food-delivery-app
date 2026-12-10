package com.codewave.userservice.service;

import com.codewave.userservice.dto.PreferenceDto;
import com.codewave.userservice.dto.UserDto;
import com.codewave.userservice.dto.UserRequest;
import com.codewave.userservice.mapper.PreferenceMapper;
import com.codewave.userservice.mapper.UserMapper;
import com.codewave.userservice.repository.PreferenceRepository;
import com.codewave.userservice.repository.UserRepository;
import com.codewave.userservice.service.Impl.UserServiceImpl;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@Disabled
@SpringBootTest
@Transactional
public class UserServiceIntegrationTest {

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PreferenceRepository preferenceRepository;
    @Autowired
    private UserMapper userMapper;
    @Autowired
    private PreferenceMapper preferenceMapper;
    @Autowired
    private UserServiceImpl service;

    @Test
    void registerUser_shouldSaveAndReturnUser(){
        //create User
        UserDto userDto = UserDto.builder()
                .firstName("Jaya Ram")
                .lastName("Shankar")
                .email("jayaram@gamil.com")
                .phoneNumber("123654789")
                .build();

        PreferenceDto userPreference = PreferenceDto.builder()
                .notifications(true)
                .theme("Black")
                .appLanguage("English")
                .build();

        UserRequest request = UserRequest.builder()
                .userDetails(userDto)
                .preferences(userPreference)
                .build();

        UserRequest result = service.register(request);

        Assertions.assertNotNull(result);
        Assertions.assertEquals("Jaya Ram", result.getUserDetails().getFirstName());


    }
}
