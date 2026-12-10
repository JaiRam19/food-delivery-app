package com.codewave.userservice;

import com.codewave.userservice.config.TestSecurityConfig;
import com.codewave.userservice.dto.PreferenceDto;
import com.codewave.userservice.dto.UserDto;
import com.codewave.userservice.dto.UserRequest;
import com.codewave.userservice.mapper.PreferenceMapper;
import com.codewave.userservice.mapper.UserMapper;
import com.codewave.userservice.testRepos.UserPreferenceTestRepository;
import com.codewave.userservice.testRepos.UserTestRepository;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

@Disabled
@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestSecurityConfig.class)
class UserServiceApplicationTests {

    @LocalServerPort
	private int port;

    private String baseUrl;

    private static TestRestTemplate restTemplate;

    @Autowired
    private UserTestRepository userTestRepository;
    @Autowired
    private UserPreferenceTestRepository userPreferenceTestRepository;
    @Autowired
    private UserMapper userMapper;
    @Autowired
    private PreferenceMapper preferenceMapper;

    @BeforeAll
    static void inti(){
        restTemplate = new TestRestTemplate();
    }

    @BeforeEach
    void setUp(){
         baseUrl = "http://localhost:" + port + "/api/users";
    }

    @Test
    void registerUser_shouldSaveAndReturnUser(){
        //create User
        UserDto userDto = UserDto.builder()
                .firstName("Jay Ram")
                .lastName("Shankar Guthula")
                .email("jayaram@gamil990.com")
                .phoneNumber("1236547729")
                .build();

        PreferenceDto userPreference = PreferenceDto.builder()
                .notifications(true)
                .theme("Light")
                .appLanguage("Telugu")
                .build();

        UserRequest request = UserRequest.builder()
                .userDetails(userDto)
                .preferences(userPreference)
                .build();
        String registerUrl = baseUrl.concat("/register");

        HttpHeaders httpHeaders = new HttpHeaders();
        httpHeaders.setBearerAuth("mock-token");
        HttpEntity<UserRequest> entity = new HttpEntity<>(request, httpHeaders);

        ResponseEntity<UserRequest> response = restTemplate.exchange(registerUrl, HttpMethod.POST, entity, UserRequest.class);

        Assertions.assertNotNull(response.getBody());
        Assertions.assertEquals("Jay Ram", response.getBody().getUserDetails().getFirstName());
        Assertions.assertNotNull(userTestRepository.findByFirstName("Jay Ram"));
        Assertions.assertEquals(1, userTestRepository.findByEmail("jayaram@gamil990.com").size());
    }

    @Test
    void testGetUserById_shouldReturnAUsesWithSameId(){
        //buil rul
        String getUserByIdUrl = baseUrl.concat("/{userId}");
        HttpHeaders httpHeaders = new HttpHeaders();
        httpHeaders.setBearerAuth("1aY75L7wlfi9");
        HttpEntity<HttpHeaders> entity = new HttpEntity<>(httpHeaders);

        ResponseEntity<UserDto> response = restTemplate.exchange(
                getUserByIdUrl,
                HttpMethod.GET,
                entity,
                UserDto.class,
                1

        );
        Assertions.assertNotNull(response.getBody());
        Assertions.assertEquals("Jaya Ram", response.getBody().getFirstName());
    }


}
